import { ChangeEvent, ReactNode, useCallback } from "react";
import Collapsible from "../../Components/Collapsible";
import Tooltip from "../../Components/Tooltip";
import { getLabel, useLanguage } from "../../Locale/Registry";
import { ExpansionType } from "../Game/Model/CardEnums";
import { GameOptions } from "../Game/Model/GameUpdate";
import { SetGameOptions } from "./Lobby";
import './Style/GameOptionsEditor.css';

export interface GameOptionProps {
    gameOptions: GameOptions;
    setGameOptions?: SetGameOptions;
}

type GameOptionsOf<T> = {
    [K in keyof Required<GameOptions>]: Required<GameOptions>[K] extends T ? { prop: K, value?: T } : never;
}[keyof GameOptions];

interface ExpansionProps {
    name: ExpansionType;
    onSelect?: (expansions: Set<ExpansionType>) => void;
    onDeselect?: (expansions: Set<ExpansionType>) => void;
}

export default function GameOptionsEditor({ gameOptions, setGameOptions }: GameOptionProps) {
    const language = useLanguage();

    const ExpansionCheckbox = useCallback(({ name, onSelect, onDeselect }: ExpansionProps) => {
        const readOnly = setGameOptions === undefined;
        const handleExpansionChange = readOnly ? undefined : (event: ChangeEvent<HTMLInputElement>) => {
            const oldValue = gameOptions.expansions?.includes(name);
            const newValue = event.target.checked;
            if (oldValue !== newValue) {
                const expansions = new Set(gameOptions.expansions ?? []);
                if (newValue) {
                    expansions.add(name);
                    if (onSelect) onSelect(expansions);
                } else {
                    expansions.delete(name);
                    if (onDeselect) onDeselect(expansions);
                }
                setGameOptions({ expansions: [...expansions] });
            }
        };

        return (<div className="option-row">
            <input id={name} type="checkbox"
                checked={gameOptions.expansions?.includes(name)}
                onChange={handleExpansionChange}
                readOnly={readOnly}
                disabled={readOnly}
            />
            <label htmlFor={name}>{getLabel(language, 'ExpansionType', name)}</label>
            <Tooltip group='ExpansionTooltip' name={name} />
        </div>);
    }, [language, gameOptions.expansions, setGameOptions]);

    const ConditionalOnExpansion = useCallback(({ expansions, exclude, children }: { expansions?: ExpansionType[], exclude?: ExpansionType[], children: ReactNode }) => {
        if ((expansions?.some(value => gameOptions.expansions?.includes(value)) ?? true) &&
            !exclude?.some(value => gameOptions.expansions?.includes(value))) {
            return children;
        } else {
            return null;
        }
    }, [gameOptions.expansions]);

    type NumberTransform = (value: number) => number;

    const numberSetter = useCallback((prop: GameOptionsOf<number>['prop'], min?: number, max?: number, transform?: NumberTransform) => {
        if (setGameOptions) return (event: ChangeEvent<HTMLInputElement>) => {
            if (event.target.value.length === 0) {
                setGameOptions({ [prop]: undefined });
            } else if (event.target.validity.valid) {
                let newValue = event.target.valueAsNumber;
                if (newValue >= 0 && (min === undefined || newValue >= min) && (max === undefined || newValue <= max)) {
                    if (transform) newValue = transform(newValue);
                    setGameOptions({ [prop]: newValue });
                }
            }
        };
    }, [setGameOptions]);

    const OptionNumber = useCallback(({ prop, value, min, max, withSlider, step, transform, reverseTransform }: GameOptionsOf<number> & {
        min?: number;
        max?: number;
        withSlider?: boolean;
        step?: number;
        transform?: NumberTransform;
        reverseTransform?: NumberTransform;
    }) => {
        const handleNumberChange = numberSetter(prop, min, max, transform);
        if (value !== undefined && reverseTransform) value = reverseTransform(value);
        return (<div className="option-row">
            <div className="option-left-column">
                <label htmlFor={prop}>{getLabel(language, 'GameOptions', prop)}</label>
                <Tooltip group='GameOptionsTooltip' name={prop} />
            </div>
            <div className="option-right-column">
                {withSlider && <input id={prop + '_range'} type="range"
                    min={min} max={max} step={step}
                    value={value}
                    onChange={handleNumberChange}
                    readOnly={handleNumberChange === undefined}
                    disabled={handleNumberChange === undefined}
                />}
                <input id={prop} type="number"
                    value={value ?? ''}
                    pattern='[0-9]{0,5}'
                    onChange={handleNumberChange}
                    readOnly={handleNumberChange === undefined}
                    disabled={handleNumberChange === undefined}
                />
            </div>
        </div>);
    }, [language, numberSetter]);

    const OptionCheckbox = useCallback(({ prop, value }: GameOptionsOf<boolean>) => {
        const readOnly = setGameOptions === undefined;
        const handleOptionChange = readOnly ? undefined : (event: ChangeEvent<HTMLInputElement>) => {
            setGameOptions({ [prop]: event.target.checked });
        };
        return (<div className="option-row">
            <input id={prop} type="checkbox"
                checked={value}
                onChange={handleOptionChange}
                readOnly={readOnly}
                disabled={readOnly}
            />
            <label htmlFor={prop}>{getLabel(language, 'GameOptions', prop)}</label>
            <Tooltip group='GameOptionsTooltip' name={prop} />
        </div>)
    }, [language, setGameOptions]);

    const getOption = <T,>(prop: GameOptionsOf<T>['prop']) => {
        let value: T | undefined;
        if (prop in gameOptions) {
            value = gameOptions[prop] as T;
        }
        return { prop, value } as GameOptionsOf<T>;
    };

    const maxCoefficient = 4.0;

    const transformVelocity = (value: number) => {
        if (value < 50) {
            // 0-50 maps to max-1 linearly
            return ((1.0 - maxCoefficient) / 50.0) * value + maxCoefficient;
        } else {
            // 50-100 maps to 1-0 linearly
            return -0.02 * value + 2.0;
        }
    };

    const reverseTransformVelocity = (coefficient: number) => {
        if (coefficient < 1) {
            // 0-1 maps to 100-50 linearly
            return Math.round(-50.0 * coefficient + 100.0);
        } else {
            // 1-max maps to 50-0 linearly
            return Math.round((50.0 * (coefficient - maxCoefficient)) / (1.0 - maxCoefficient));
        }
    };

    return (<div className="game-options-editor">
        <div className="game-options-group">
            <Collapsible label={getLabel(language, 'GameOptions', 'expansions')} storageKey="expand_expansions" defaultExpanded>
                <ExpansionCheckbox name='dodgecity' />
                <ExpansionCheckbox name='highnoon' onSelect={e => e.add('ghost_cards')} />
                <ExpansionCheckbox name='fistfulofcards' onSelect={e => e.add('ghost_cards')} />
                <ExpansionCheckbox name='wildwestshow' onSelect={e => { e.add('ghost_cards'); e.add('wildwestshow_characters'); }} onDeselect={e => e.delete('wildwestshow_characters')} />
                <ExpansionCheckbox name='goldrush' />
                <ExpansionCheckbox name='valleyofshadows' onSelect={e => { e.delete('udolistinu'); e.add('ghost_cards'); }} />
                <ExpansionCheckbox name='armedanddangerous' />
                <ExpansionCheckbox name='greattrainrobbery' onSelect={e => e.add('ghost_cards')} />
                <ExpansionCheckbox name='mostwanted' />
                <ExpansionCheckbox name='legends' onSelect={e => e.add('legends_basemod')} onDeselect={e => e.delete('legends_basemod')} />
            </Collapsible>
            <Collapsible label={getLabel(language, 'GameOptions', 'variations')} storageKey="expand_variations" defaultExpanded>
                <ExpansionCheckbox name='ghost_cards' />
                <ExpansionCheckbox name='wildwestshow_characters' />
                <ExpansionCheckbox name='shadowgunslingers' />
                <ExpansionCheckbox name='stickofdynamite' />
                <ExpansionCheckbox name='legends_basemod' onDeselect={e => e.delete('legends')} />
            </Collapsible>
            <Collapsible label={getLabel(language, 'GameOptions', 'extras')} storageKey="expand_extras">
                <ExpansionCheckbox name='udolistinu' onSelect={e => { e.delete('valleyofshadows'); e.add('ghost_cards'); }} />
                <ExpansionCheckbox name='canyondiablo' />
                <ExpansionCheckbox name='frontier' onSelect={e => { e.add('armedanddangerous'); }} />
		<ExpansionCheckbox name='vlcata' onSelect={e => { e.add('dodgecity'); }} />
                <ExpansionCheckbox name='crazy_greygory' />
            </Collapsible>
        </div>
        <div className="game-options-group">
            <Collapsible label={getLabel(language, 'ui', 'GAME_OPTIONS')} storageKey="expand_options" defaultExpanded>
                <OptionNumber {...getOption('max_players')} min={3} max={8} withSlider />

                <OptionCheckbox {...getOption('add_bots')} />
                {gameOptions.add_bots && <>
                    <OptionNumber {...getOption('bot_play_timer')} max={10000} step={50} withSlider />
                    <OptionCheckbox {...getOption('allow_bot_rejoin')} />
                </>}

                <hr />
                <ConditionalOnExpansion exclude={['crazy_greygory']}>
                    { !gameOptions.all_characters && <OptionNumber {...getOption('character_choice')} min={1} max={3} withSlider /> }
                    <OptionCheckbox {...getOption('all_characters')} />
                </ConditionalOnExpansion>
                <OptionCheckbox {...getOption('only_base_characters')} />
                <OptionCheckbox {...getOption('all_characters')} />
                <hr />
                <ConditionalOnExpansion expansions={['highnoon', 'fistfulofcards']}>
                    <OptionNumber {...getOption('scenario_deck_size')} max={30} 

withSlider />
                    <hr />
                </ConditionalOnExpansion>
                <OptionCheckbox {...getOption('quick_discard_all')} />
                <OptionCheckbox {...getOption('auto_pick_predraw')} />
                <OptionCheckbox {...getOption('instant_initial_draw')} />
                <OptionCheckbox {...getOption('prompt_target_immunity')} />
                <Collapsible label={<hr/>} storageKey="expand_extra_options">
                    <OptionNumber {...getOption('duration_coefficient')} min={0} max={100} withSlider transform={transformVelocity} reverseTransform={reverseTransformVelocity} />
                    <OptionNumber {...getOption('auto_resolve_timer')} max={5000} step={50} withSlider />
                    <ConditionalOnExpansion expansions={['valleyofshadows', 'udolistinu', 'canyondiablo']}>
                        <OptionNumber {...getOption('damage_timer')} max={5000} step={50} withSlider />
                    </ConditionalOnExpansion>
                    <ConditionalOnExpansion expansions={['valleyofshadows', 'udolistinu']}>
                        <OptionNumber {...getOption('escape_timer')} max={10000} step={50} withSlider />
                    </ConditionalOnExpansion>
                    <hr />
                    <OptionNumber {...getOption('game_seed')} />
                </Collapsible>
            </Collapsible>
        </div>
    </div>);
}
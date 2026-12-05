import React, { useContext } from "react";
import { CardRegistryEntry, getLabel, getRegistries, Language, useLanguage } from "../../Locale/Registry";
import { getUser, LobbyContext } from "../Lobby/Lobby";
import { clipUsername } from "../Lobby/LobbyUser";
import CardSignView from "./CardSignView";
import { GameStateContext } from "./GameScene";
import { CardSign } from "./Model/CardData";
import { GameTable, getCardData, getPlayer, isCardKnown } from "./Model/GameTable";
import { FormatArg, GameString, PlayerId } from "./Model/GameUpdate";
import "./Style/GameStringComponent.css";

export interface CardNameProps {
    name: string;
    sign?: CardSign;
}

export function getCardRegistryEntry(language: Language, name: string): CardRegistryEntry {
    const { cardRegistry } = getRegistries(language);
    if (name in cardRegistry) {
        return cardRegistry[name];
    }
    return { name, hideTitle: true };
}

export function getLocalizedCardName(language: Language, name: string): string {
    return getCardRegistryEntry(language, name).name;
}

export function LocalizedCardName({ name, sign }: CardNameProps): JSX.Element {
    const language = useLanguage();
    const localizedName = getLocalizedCardName(language, name);
    if (sign && sign.rank !== 'none' && sign.suit !== 'none') {
        return <span className="card-name">{localizedName} <span className="inline-block">(<CardSignView sign={sign} />)</span></span>;
    } else {
        return <span className="card-name">{localizedName}</span>;
    }
}

export interface PlayerNameProps {
    id: PlayerId;
}

export function PlayerNameView({ id }: PlayerNameProps) {
    const { table } = useContext(GameStateContext);
    const { users } = useContext(LobbyContext);
    const language = useLanguage();

    const player = getPlayer(table, id);
    const user = getUser(users, player.user_id);
    const username = clipUsername(language, user.username);
    
    return <span className="player-name">{username}</span>;
}

export interface GameStringProps {
    message: GameString;
}

function UnknownCard() {
    const language = useLanguage();
    return (
        <span className="card-name unknown-name">{getLabel(language, 'ui', 'UNKNOWN_CARD')}</span>
    );
}

function UnknownPlayer() {
    const language = useLanguage();
    return (
        <span className="player-name unknown-name">{getLabel(language, 'ui', 'UNKNOWN_PLAYER')}</span>
    );
}

function transformFormatArg(table: GameTable, arg: FormatArg): number | JSX.Element {
    switch (arg.type) {
        case 'number':
            return arg.value;
        case 'order':
            if (arg.value) {
                const cardData = getCardData(table, arg.value);
                return <LocalizedCardName name={cardData.name} sign={cardData.sign} />;
            } else {
                return <UnknownCard />;
            }
        case 'card':
            if (isCardKnown(arg.value)) {
                return <LocalizedCardName name={arg.value.cardData.name} sign={arg.value.cardData.sign} />;
            } else {
                return <UnknownCard />;
            }
        case 'player':
            if (arg.value) {
                return <PlayerNameView id={arg.value} />;
            } else {
                return <UnknownPlayer />;
            }
        default:
            throw new Error('Invalid FormatArg type');
    }
}

const GameStringComponent = React.memo(({ message }: GameStringProps) => {
    const { table } = useContext(GameStateContext);
    const language = useLanguage();
    const { gameStringRegistry } = getRegistries(language);

    if (message.format in gameStringRegistry) {
        const value = gameStringRegistry[message.format];
        if (typeof value === 'function') {
            return value(...message.args.map(arg => transformFormatArg(table, arg)))
        } else {
            return value;
        }
    } else {
        return <>{message.format}</>;
    }
});

export default GameStringComponent;
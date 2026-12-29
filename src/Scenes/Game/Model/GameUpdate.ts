import { Milliseconds, UserId } from "../../../Model/ServerMessage";
import { Container, ParseState, parseContainer } from "../../../Utils/ArrayUtils";
import { Empty } from "../../../Utils/UnionUtils";
import { CardData, EffectListType } from "./CardData";
import { DeckType, ExpansionType, GameFlag, PlayerFlag, PlayerRole, PocketType, SoundId, TokenType } from "./CardEnums";
import { Card } from "./GameTable";

export type CardId = number;
export type CardOrder = number;
export type PlayerId = number;

export interface Duration {
    duration: Milliseconds;
}

export type FormatArg = 
    { type: 'number', value: number } |
    { type: 'order', value: CardOrder } |
    { type: 'card', value: Card } |
    { type: 'player', value: PlayerId };

export interface GameString {
    format: string;
    args: FormatArg[];
}

export type RawGameString = string;

export function parseGameString(rawString: RawGameString): GameString {
    const parts = rawString.split(';');
    if (parts.length === 0) {
        throw new Error('Invalid GameString')
    }
    const args: FormatArg[] = [];
    for (let i=1; i<parts.length; ++i) {
        const part = parts[i];
        if (part.length === 0) {
            throw new Error('Invalid GameString format arg: ' + part);
        }
        const type = part[0];
        const value = parseInt(part.substring(1));
        if (isNaN(value)) {
            throw new Error('Invalid GameString format arg: ' + part);
        }
        switch (type) {
        case 'n':
            args.push({ type: 'number', value });
            break;
        case 'c':
            args.push({ type: 'order', value });
            break;
        case 'p':
            args.push({ type: 'player', value });
            break;
        }
    }
    return { format: parts[0], args };
}

export interface CardDataUpdate {
    order: CardOrder;
    data: CardData;
}

export interface PreloadAssets {
    sounds: string[];
}

export interface AddCardsUpdate {
    card_ids: ({ id: CardId, deck: DeckType } | { id: CardId, order: CardOrder })[];
    pocket: PocketType;
    player: PlayerId | null;
}

export interface RemoveCardsUpdate {
    cards: CardId[];
}

export type PocketPosition = 'begin' | 'end' | 'random';

export interface MoveCardUpdate {
    card: CardId;
    player: PlayerId | null;
    pocket: PocketType;
    position: PocketPosition;
}

export type TokenPosition = { table: Empty } | { card: CardId } | { player: PlayerId };

export interface AddTokensUpdate {
    token_type: TokenType;
    num_tokens: number;
    target: TokenPosition;
}

export interface MoveTokensUpdate {
    token_type: TokenType;
    num_tokens: number;
    origin: TokenPosition;
    target: TokenPosition;
}

export interface MoveTrainUpdate {
    position: number;
}

export type ShufflePocket = 'main_deck' | 'shop_deck' | 'train_deck' | 'feats_deck';

export interface DeckShuffledUpdate {
    pocket: ShufflePocket;
}

export interface ShowCardUpdate {
    card: CardId;
    order: CardOrder;
}

export interface HideCardUpdate {
    card: CardId;
}

export interface ExchangeCardUpdate {
    card: CardId;
    new_card: CardId;
    order: CardOrder;
}

export interface TapCardUpdate {
    card: CardId;
    inactive: boolean;
}

export interface FlashCardUpdate {
    cards: CardId[];
}

export interface ShortPauseUpdate {
    card: CardId | null;
}

export interface PlayerAddUpdate {
    players: {
        player_id: PlayerId,
        user_id: UserId
    }[];
}

export interface PlayerOrderUpdate {
    players: PlayerId[];
}

export interface PlayerHpUpdate {
    player: PlayerId;
    hp: number;
}

export interface PlayerGoldUpdate {
    player: PlayerId;
    gold: number;
}

export interface PlayerShowRoleUpdate {
    player: PlayerId;
    role: PlayerRole;
}

export interface PlayerFlagsUpdate {
    player: PlayerId;
    flags: PlayerFlag[];
}

export interface PlayerDistances {
    distance_mods: { player: PlayerId, value: number }[];
    range_mod: number;
    weapon_range: number;
}

export interface TimerStatusArgs {
    timer_id: number;
    duration: Milliseconds;
}

export type EffectContext = Partial<{
    repeat_card: CardId,
    forced_play: CardId,
    card_choice: CardId,
    train_card: CardId,
    train_advance: boolean,
    ignore_distances: boolean,
    distance_start: PlayerId,
}>;

export interface PlayableCardInfo {
    card: CardId;
    effect_list: EffectListType;
    modifiers: {
        card: CardId,
        effect_list: EffectListType
    }[];
    context: EffectContext | null;
}

interface RequestStatusBase<K extends ParseState> {
    origin_card: CardId | null;
    origin: PlayerId | null;
    target: PlayerId | null;
    status_text: { raw: RawGameString, parsed: GameString }[K];
    respond_cards: PlayableCardInfo[];
    unknown_cards: ShowCardUpdate[];
    highlight_cards: Container<K, CardId>;
    distances: PlayerDistances;
    target_set_players: Container<K, PlayerId>;
    target_set_cards: Container<K, CardId>;
    timer: TimerStatusArgs | null;
}

export type RawRequestStatus = RequestStatusBase<'raw'>;
export type RequestStatus = RequestStatusBase<'parsed'>;

export function parseRequestStatus(request: RawRequestStatus): RequestStatus {
    return {
        ...request,
        status_text: parseGameString(request.status_text),
        highlight_cards: parseContainer(request.highlight_cards),
        target_set_players: parseContainer(request.target_set_players),
        target_set_cards: parseContainer(request.target_set_cards)
    }
}

export interface StatusReady {
    play_cards: PlayableCardInfo[];
    unknown_cards: ShowCardUpdate[];
    distances: PlayerDistances;
}

export type RawStatusReady = StatusReady;

export function parseStatusReady(request: RawStatusReady): StatusReady {
    return request;
}

export type GameOptions = Partial<{
    expansions: ExpansionType[];
    character_choice: number;
    all_characters: boolean;
    max_players: number;
    add_bots: boolean;
    allow_beer_in_duel: boolean;
    quick_discard_all: boolean;
    auto_pick_predraw: boolean;
    prompt_target_immunity: boolean;
    allow_bot_rejoin: boolean;
    only_base_characters: boolean;
    instant_initial_draw: boolean;
    scenario_deck_size: number;
    auto_resolve_timer: Milliseconds;
    damage_timer: Milliseconds;
    escape_timer: Milliseconds;
    bot_play_timer: Milliseconds;
    game_seed: number;
    duration_coefficient: number;
}>;

export type GameTableUpdate = 
    { add_card_data: CardDataUpdate } |
    { add_cards: AddCardsUpdate & Duration } |
    { remove_cards: RemoveCardsUpdate & Duration } |
    { player_add: PlayerAddUpdate } |
    { player_order: PlayerOrderUpdate & Duration } |
    { player_hp: PlayerHpUpdate & Duration } |
    { player_show_role: PlayerShowRoleUpdate & Duration } |
    { player_flags: PlayerFlagsUpdate } |
    { switch_turn: PlayerId } |
    { move_card: MoveCardUpdate & Duration } |
    { deck_shuffled: DeckShuffledUpdate & Duration } |
    { show_card: ShowCardUpdate & Duration } |
    { hide_card: HideCardUpdate & Duration } |
    { exchange_card: ExchangeCardUpdate & Duration } |
    { tap_card: TapCardUpdate & Duration } |
    { flash_card: FlashCardUpdate & Duration } |
    { short_pause: ShortPauseUpdate & Duration } |
    { add_tokens: AddTokensUpdate } |
    { move_tokens: MoveTokensUpdate & Duration } |
    { move_train: MoveTrainUpdate & Duration } |
    { game_flags: GameFlag[] };

export type SyntheticTableUpdate =
    { player_order_end: PlayerOrderUpdate } |
    { player_animation_end: PlayerId } |
    { remove_cards_end: RemoveCardsUpdate } |
    { move_card_end: MoveCardUpdate } |
    { deck_shuffled_end: DeckShuffledUpdate } |
    { card_animation_end: CardId } |
    { cards_animation_end: CardId[] } |
    { move_tokens_end: MoveTokensUpdate } |
    { move_train_end: MoveTrainUpdate };

export type TableUpdate = GameTableUpdate | SyntheticTableUpdate;

export type GameStateUpdate = 
    { preload_assets: PreloadAssets } |
    { game_error: RawGameString } |
    { game_log: RawGameString } |
    { game_prompt: RawGameString } |
    { play_sound: SoundId } |
    { request_status: RawRequestStatus } | 
    { status_ready: RawStatusReady } |
    { status_clear: Empty } |
    { clear_logs: Empty };

export type GameUpdate = GameTableUpdate | GameStateUpdate;
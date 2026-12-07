import { GameOptions, GameUpdate } from "../Scenes/Game/Model/GameUpdate";
import { Container, ParseState, parseContainer } from "../Utils/ArrayUtils";
import { Empty } from "../Utils/UnionUtils";

export type LobbyId = number;
export type GameId = number;
export type UserId = number;
export type Milliseconds = number;

export interface ClientAccepted {
    session_id: number;
}

export type LobbySecurityEnum = 'open' | 'unlocked' | 'locked';

export type LobbyStateEnum = 'waiting' | 'playing' | 'finished';

export interface LobbyValue {
    lobby_id: LobbyId;
    name: string;
    num_players: number;
    num_bots: number;
    num_spectators: number;
    security: LobbySecurityEnum;
    state: LobbyStateEnum;
}

export interface LobbyEntered {
    user_id: UserId;
    lobby_id: LobbyId;
    name: string;
    options: GameOptions;
}

export interface LobbyRemoved {
    lobby_id: LobbyId;
}

export type LobbyChatFlag = 'is_read' | 'translated';

export type LobbyUserFlag = 'disconnected' | 'lobby_owner' | 'spectator' | 'muted';

interface UserValueBase<K extends ParseState> {
    user_id: UserId;
    username: string;
    propic: string | null;
    flags: Container<K, LobbyUserFlag>;
    lifetime: Milliseconds;
}

export type RawUserValue = UserValueBase<'raw'>;
export type UserValue = UserValueBase<'parsed'>;

export function parseUserValue(user: RawUserValue): UserValue {
    return { ...user, flags: parseContainer(user.flags) };
}

export type LobbyChatArg =
    {user: UserId} |
    {integer: number} |
    {string: string};

interface ChatMessageBase<K extends ParseState> {
    user_id: number;
    message: string;
    args: LobbyChatArg[];
    flags: Container<K, LobbyChatFlag>;
}

export type RawChatMessage = ChatMessageBase<'raw'>;
export type ChatMessage = ChatMessageBase<'parsed'>;

export function parseChatMessage(message: RawChatMessage): ChatMessage {
    return { ...message, flags: parseContainer(message.flags) };
}

export interface GameStarted {
    game_id: GameId;
}

export type ServerMessage =
    {ping: Empty} |
    {client_accepted: ClientAccepted} |
    {lobby_error: string} |
    {lobby_update: LobbyValue} |
    {lobby_entered: LobbyEntered} |
    {lobby_game_options: GameOptions} |
    {lobby_removed: LobbyRemoved} |
    {lobby_user_update: RawUserValue} |
    {lobby_kick: Empty} |
    {lobby_chat: RawChatMessage} |
    {game_update: GameUpdate} |
    {game_started: GameStarted};
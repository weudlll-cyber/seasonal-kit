export declare const FRAME_MESSAGES: {
    readonly chat: {
        readonly source: "seasonal-chat";
        readonly host: "seasonal-chat-host";
        readonly ready: {
            readonly type: "ready";
            readonly room: "mini-games";
            readonly signedIn: true;
        };
        readonly unread: {
            readonly type: "unread";
            readonly room: "mini-games";
            readonly count: 3;
        };
        readonly resize: {
            readonly type: "resize";
            readonly height: 480;
        };
        readonly view: {
            readonly type: "view";
            readonly view: "open";
        };
    };
    readonly call: {
        readonly source: "seasonal-call";
        readonly host: "seasonal-call-host";
        readonly ready: {
            readonly type: "ready";
            readonly call: 7;
            readonly status: "live";
            readonly signedIn: true;
        };
        readonly live: {
            readonly type: "live";
            readonly listening: true;
        };
        readonly ended: {
            readonly type: "ended";
            readonly reason: "ended";
        };
        readonly speaking: {
            readonly type: "speaking";
            readonly active: true;
        };
        readonly resize: {
            readonly type: "resize";
            readonly mode: "picture";
            readonly width: 338;
            readonly height: 190;
        };
        readonly error: {
            readonly type: "error";
            readonly code: "call_full";
        };
    };
};
type Frame = keyof typeof FRAME_MESSAGES;
export declare function framePage(frame: Frame, ready: Readonly<Record<string, unknown>> | null): string;
export {};

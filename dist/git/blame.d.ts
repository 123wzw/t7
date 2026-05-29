export interface GitBlameInfo {
    author: string;
    email: string;
    date: string;
    commit: string;
    summary: string;
}
export interface GitBlameCache {
    [filePath: string]: {
        [line: number]: GitBlameInfo | null;
    };
}
export declare function getGitBlame(filePath: string, lineNumber: number, cache?: GitBlameCache): GitBlameInfo | null;
export declare function isGitRepository(filePath: string): boolean;
export declare function formatBlameInfo(info: GitBlameInfo | null): string;
export declare function formatBlameShort(info: GitBlameInfo | null): string;
//# sourceMappingURL=blame.d.ts.map
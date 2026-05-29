import * as ts from 'typescript';
export interface NestingDepthResult {
    functionName: string;
    maxDepth: number;
    line: number;
    deepestPath: NestingDetail[];
    isCallback: boolean;
}
export interface NestingDetail {
    kind: string;
    line: number;
    description: string;
}
export declare class NestingDepthVisitor {
    private results;
    private scopeStack;
    private sourceFile;
    analyze(sourceFile: ts.SourceFile): NestingDepthResult[];
    private visit;
    private isFunctionLike;
    private isCallbackFunction;
    private getNestingNodeType;
    private enterFunction;
    private exitFunction;
    private flushRemainingScopes;
    private enterNestingLevel;
    private exitNestingLevel;
    private getCurrentScope;
    private getFunctionName;
    private getLineNumber;
}
export declare function calculateNestingDepth(sourceFile: ts.SourceFile): NestingDepthResult[];
//# sourceMappingURL=nesting_depth.d.ts.map
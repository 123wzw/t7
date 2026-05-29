import * as ts from 'typescript';
export interface CyclomaticComplexityResult {
    complexity: number;
    functionName: string;
    line: number;
    details: ComplexityDetail[];
    isCallback: boolean;
}
export interface ComplexityDetail {
    kind: string;
    line: number;
    description: string;
}
export declare class CyclomaticComplexityVisitor {
    private results;
    private scopeStack;
    private sourceFile;
    analyze(sourceFile: ts.SourceFile): CyclomaticComplexityResult[];
    private visit;
    private isFunctionLike;
    private isCallbackFunction;
    private enterFunction;
    private exitFunction;
    private flushRemainingScopes;
    private getFunctionName;
    private getLineNumber;
    private getCurrentScope;
    private addComplexity;
    private checkNodeForComplexity;
    private handleIfStatement;
    private handleSwitchStatement;
    private handleBinaryExpression;
    private handleCallExpression;
    private handlePropertyAccess;
    private handleElementAccess;
}
export declare function calculateCyclomaticComplexity(sourceFile: ts.SourceFile): CyclomaticComplexityResult[];
//# sourceMappingURL=cyclomatic.d.ts.map
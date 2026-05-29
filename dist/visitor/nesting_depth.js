"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.NestingDepthVisitor = void 0;
exports.calculateNestingDepth = calculateNestingDepth;
const ts = __importStar(require("typescript"));
class NestingDepthVisitor {
    constructor() {
        this.results = [];
        this.scopeStack = [];
        this.sourceFile = null;
    }
    analyze(sourceFile) {
        this.results = [];
        this.scopeStack = [];
        this.sourceFile = sourceFile;
        this.visit(sourceFile);
        this.flushRemainingScopes();
        return this.results;
    }
    visit(node) {
        if (this.isFunctionLike(node)) {
            this.enterFunction(node);
            ts.forEachChild(node, (child) => this.visit(child));
            this.exitFunction();
        }
        else {
            const nestingNode = this.getNestingNodeType(node);
            if (nestingNode) {
                this.enterNestingLevel(node, nestingNode);
                ts.forEachChild(node, (child) => this.visit(child));
                this.exitNestingLevel();
            }
            else {
                ts.forEachChild(node, (child) => this.visit(child));
            }
        }
    }
    isFunctionLike(node) {
        return (ts.isFunctionDeclaration(node) ||
            ts.isFunctionExpression(node) ||
            ts.isArrowFunction(node) ||
            ts.isMethodDeclaration(node));
    }
    isCallbackFunction(node) {
        let parent = node.parent;
        while (parent) {
            if (ts.isCallExpression(parent) || ts.isNewExpression(parent)) {
                return true;
            }
            if (ts.isVariableDeclaration(parent) || ts.isFunctionDeclaration(parent)) {
                return false;
            }
            parent = parent.parent;
        }
        return false;
    }
    getNestingNodeType(node) {
        if (ts.isBlock(node) && node.parent && ts.isTryStatement(node.parent) && node.parent.finallyBlock === node) {
            return { kind: 'FinallyBlock', description: 'finally 块' };
        }
        switch (node.kind) {
            case ts.SyntaxKind.IfStatement:
                return { kind: 'IfStatement', description: 'if 语句' };
            case ts.SyntaxKind.SwitchStatement:
                return { kind: 'SwitchStatement', description: 'switch 语句' };
            case ts.SyntaxKind.CaseClause:
                return { kind: 'CaseClause', description: 'case 分支' };
            case ts.SyntaxKind.DefaultClause:
                return { kind: 'DefaultClause', description: 'default 分支' };
            case ts.SyntaxKind.ForStatement:
                return { kind: 'ForStatement', description: 'for 循环' };
            case ts.SyntaxKind.ForInStatement:
                return { kind: 'ForInStatement', description: 'for...in 循环' };
            case ts.SyntaxKind.ForOfStatement:
                return { kind: 'ForOfStatement', description: 'for...of 循环' };
            case ts.SyntaxKind.WhileStatement:
                return { kind: 'WhileStatement', description: 'while 循环' };
            case ts.SyntaxKind.DoStatement:
                return { kind: 'DoStatement', description: 'do...while 循环' };
            case ts.SyntaxKind.TryStatement:
                return { kind: 'TryStatement', description: 'try 语句' };
            case ts.SyntaxKind.CatchClause:
                return { kind: 'CatchClause', description: 'catch 块' };
            case ts.SyntaxKind.Block:
                if (node.parent &&
                    !ts.isFunctionLike(node.parent) &&
                    !ts.isIfStatement(node.parent) &&
                    !ts.isForStatement(node.parent) &&
                    !ts.isForInStatement(node.parent) &&
                    !ts.isForOfStatement(node.parent) &&
                    !ts.isWhileStatement(node.parent) &&
                    !ts.isDoStatement(node.parent) &&
                    !ts.isTryStatement(node.parent) &&
                    !ts.isCatchClause(node.parent) &&
                    !ts.isSwitchStatement(node.parent) &&
                    !ts.isCaseClause(node.parent) &&
                    !ts.isDefaultClause(node.parent)) {
                    return { kind: 'Block', description: '代码块' };
                }
                return null;
            default:
                return null;
        }
    }
    enterFunction(node) {
        const functionName = this.getFunctionName(node);
        const startLine = this.getLineNumber(node.getStart());
        const isCallback = this.isCallbackFunction(node);
        const scope = {
            name: functionName,
            currentDepth: 0,
            maxDepth: 0,
            startLine: startLine,
            currentPath: [],
            deepestPath: [],
            isCallback,
        };
        this.scopeStack.push(scope);
    }
    exitFunction() {
        if (this.scopeStack.length > 0) {
            const scope = this.scopeStack.pop();
            this.results.push({
                functionName: scope.name,
                maxDepth: scope.maxDepth,
                line: scope.startLine,
                deepestPath: [...scope.deepestPath],
                isCallback: scope.isCallback,
            });
        }
    }
    flushRemainingScopes() {
        while (this.scopeStack.length > 0) {
            const scope = this.scopeStack.pop();
            this.results.push({
                functionName: scope.name,
                maxDepth: scope.maxDepth,
                line: scope.startLine,
                deepestPath: [...scope.deepestPath],
                isCallback: scope.isCallback,
            });
        }
    }
    enterNestingLevel(node, nestingInfo) {
        const currentScope = this.getCurrentScope();
        if (!currentScope)
            return;
        currentScope.currentDepth++;
        const detail = {
            kind: nestingInfo.kind,
            line: this.getLineNumber(node.getStart()),
            description: nestingInfo.description,
        };
        currentScope.currentPath.push(detail);
        if (currentScope.currentDepth > currentScope.maxDepth) {
            currentScope.maxDepth = currentScope.currentDepth;
            currentScope.deepestPath = [...currentScope.currentPath];
        }
    }
    exitNestingLevel() {
        const currentScope = this.getCurrentScope();
        if (!currentScope)
            return;
        currentScope.currentDepth--;
        currentScope.currentPath.pop();
    }
    getCurrentScope() {
        if (this.scopeStack.length > 0) {
            return this.scopeStack[this.scopeStack.length - 1];
        }
        return null;
    }
    getFunctionName(node) {
        if (ts.isFunctionDeclaration(node) && node.name) {
            return node.name.getText();
        }
        if (ts.isMethodDeclaration(node) && node.name) {
            return node.name.getText();
        }
        if (ts.isVariableDeclaration(node.parent) && node.parent.name) {
            return node.parent.name.getText();
        }
        return 'anonymous';
    }
    getLineNumber(pos) {
        if (!this.sourceFile)
            return 0;
        return this.sourceFile.getLineAndCharacterOfPosition(pos).line + 1;
    }
}
exports.NestingDepthVisitor = NestingDepthVisitor;
function calculateNestingDepth(sourceFile) {
    const visitor = new NestingDepthVisitor();
    return visitor.analyze(sourceFile);
}
//# sourceMappingURL=nesting_depth.js.map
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
exports.CyclomaticComplexityVisitor = void 0;
exports.calculateCyclomaticComplexity = calculateCyclomaticComplexity;
const ts = __importStar(require("typescript"));
class CyclomaticComplexityVisitor {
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
            this.checkNodeForComplexity(node);
            ts.forEachChild(node, (child) => this.visit(child));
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
    enterFunction(node) {
        const functionName = this.getFunctionName(node);
        const startLine = this.getLineNumber(node.getStart());
        const isCallback = this.isCallbackFunction(node);
        const scope = {
            name: functionName,
            complexity: 1,
            startLine: startLine,
            details: [],
            isCallback,
        };
        this.scopeStack.push(scope);
    }
    exitFunction() {
        if (this.scopeStack.length > 0) {
            const scope = this.scopeStack.pop();
            this.results.push({
                functionName: scope.name,
                complexity: scope.complexity,
                line: scope.startLine,
                details: [...scope.details],
                isCallback: scope.isCallback,
            });
        }
    }
    flushRemainingScopes() {
        while (this.scopeStack.length > 0) {
            const scope = this.scopeStack.pop();
            this.results.push({
                functionName: scope.name,
                complexity: scope.complexity,
                line: scope.startLine,
                details: [...scope.details],
                isCallback: scope.isCallback,
            });
        }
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
    getCurrentScope() {
        if (this.scopeStack.length > 0) {
            return this.scopeStack[this.scopeStack.length - 1];
        }
        return null;
    }
    addComplexity(kind, node, description) {
        const currentScope = this.getCurrentScope();
        if (currentScope) {
            currentScope.complexity++;
            currentScope.details.push({
                kind,
                line: this.getLineNumber(node.getStart()),
                description,
            });
        }
    }
    checkNodeForComplexity(node) {
        if (!this.getCurrentScope())
            return;
        switch (node.kind) {
            case ts.SyntaxKind.IfStatement:
                this.handleIfStatement(node);
                break;
            case ts.SyntaxKind.SwitchStatement:
                this.handleSwitchStatement(node);
                break;
            case ts.SyntaxKind.CatchClause:
                this.addComplexity('CatchClause', node, 'try/catch 块');
                break;
            case ts.SyntaxKind.ConditionalExpression:
                this.addComplexity('ConditionalExpression', node, '三元运算符 ?:');
                break;
            case ts.SyntaxKind.BinaryExpression:
                this.handleBinaryExpression(node);
                break;
            case ts.SyntaxKind.ForStatement:
                this.addComplexity('ForStatement', node, 'for 循环');
                break;
            case ts.SyntaxKind.ForInStatement:
                this.addComplexity('ForInStatement', node, 'for...in 循环');
                break;
            case ts.SyntaxKind.ForOfStatement:
                this.addComplexity('ForOfStatement', node, 'for...of 循环');
                break;
            case ts.SyntaxKind.WhileStatement:
                this.addComplexity('WhileStatement', node, 'while 循环');
                break;
            case ts.SyntaxKind.DoStatement:
                this.addComplexity('DoStatement', node, 'do...while 循环');
                break;
            case ts.SyntaxKind.CallExpression:
                this.handleCallExpression(node);
                break;
            case ts.SyntaxKind.PropertyAccessExpression:
                this.handlePropertyAccess(node);
                break;
            case ts.SyntaxKind.ElementAccessExpression:
                this.handleElementAccess(node);
                break;
        }
    }
    handleIfStatement(node) {
        this.addComplexity('IfStatement', node, 'if 条件判断');
        if (node.elseStatement && ts.isIfStatement(node.elseStatement)) {
            this.addComplexity('ElseIf', node.elseStatement, 'else if 分支');
        }
        else if (node.elseStatement) {
            this.addComplexity('Else', node.elseStatement, 'else 分支');
        }
    }
    handleSwitchStatement(node) {
        this.addComplexity('SwitchStatement', node, 'switch 语句');
        for (const clause of node.caseBlock.clauses) {
            if (ts.isCaseClause(clause)) {
                this.addComplexity('CaseClause', clause, `case 分支`);
            }
            else if (ts.isDefaultClause(clause)) {
                this.addComplexity('DefaultClause', clause, 'default 分支');
            }
        }
    }
    handleBinaryExpression(node) {
        if (node.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken ||
            node.operatorToken.kind === ts.SyntaxKind.BarBarToken) {
            const op = node.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken ? '&&' : '||';
            this.addComplexity('LogicalOperator', node, `逻辑运算符 ${op}`);
        }
    }
    handleCallExpression(node) {
        if (ts.isOptionalChain(node.expression)) {
            this.addComplexity('OptionalChain', node, '可选链调用 ?.()');
        }
    }
    handlePropertyAccess(node) {
        if (node.questionDotToken) {
            this.addComplexity('OptionalChain', node, '可选链访问 ?.');
        }
    }
    handleElementAccess(node) {
        if (node.questionDotToken) {
            this.addComplexity('OptionalChain', node, '可选链元素访问 ?.[]');
        }
    }
}
exports.CyclomaticComplexityVisitor = CyclomaticComplexityVisitor;
function calculateCyclomaticComplexity(sourceFile) {
    const visitor = new CyclomaticComplexityVisitor();
    return visitor.analyze(sourceFile);
}
//# sourceMappingURL=cyclomatic.js.map
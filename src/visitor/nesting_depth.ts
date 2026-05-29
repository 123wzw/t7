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

interface FunctionScope {
  name: string;
  currentDepth: number;
  maxDepth: number;
  startLine: number;
  currentPath: NestingDetail[];
  deepestPath: NestingDetail[];
  isCallback: boolean;
}

export class NestingDepthVisitor {
  private results: NestingDepthResult[] = [];
  private scopeStack: FunctionScope[] = [];
  private sourceFile: ts.SourceFile | null = null;

  analyze(sourceFile: ts.SourceFile): NestingDepthResult[] {
    this.results = [];
    this.scopeStack = [];
    this.sourceFile = sourceFile;
    this.visit(sourceFile);
    this.flushRemainingScopes();
    return this.results;
  }

  private visit(node: ts.Node): void {
    if (this.isFunctionLike(node)) {
      this.enterFunction(node as ts.FunctionLikeDeclaration);
      ts.forEachChild(node, (child) => this.visit(child));
      this.exitFunction();
    } else {
      const nestingNode = this.getNestingNodeType(node);
      if (nestingNode) {
        this.enterNestingLevel(node, nestingNode);
        ts.forEachChild(node, (child) => this.visit(child));
        this.exitNestingLevel();
      } else {
        ts.forEachChild(node, (child) => this.visit(child));
      }
    }
  }

  private isFunctionLike(node: ts.Node): boolean {
    return (
      ts.isFunctionDeclaration(node) ||
      ts.isFunctionExpression(node) ||
      ts.isArrowFunction(node) ||
      ts.isMethodDeclaration(node)
    );
  }

  private isCallbackFunction(node: ts.FunctionLikeDeclaration): boolean {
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

  private getNestingNodeType(node: ts.Node): { kind: string; description: string } | null {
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
        if (
          node.parent &&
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
          !ts.isDefaultClause(node.parent)
        ) {
          return { kind: 'Block', description: '代码块' };
        }
        return null;
      default:
        return null;
    }
  }

  private enterFunction(node: ts.FunctionLikeDeclaration): void {
    const functionName = this.getFunctionName(node);
    const startLine = this.getLineNumber(node.getStart());
    const isCallback = this.isCallbackFunction(node);

    const scope: FunctionScope = {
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

  private exitFunction(): void {
    if (this.scopeStack.length > 0) {
      const scope = this.scopeStack.pop()!;
      this.results.push({
        functionName: scope.name,
        maxDepth: scope.maxDepth,
        line: scope.startLine,
        deepestPath: [...scope.deepestPath],
        isCallback: scope.isCallback,
      });
    }
  }

  private flushRemainingScopes(): void {
    while (this.scopeStack.length > 0) {
      const scope = this.scopeStack.pop()!;
      this.results.push({
        functionName: scope.name,
        maxDepth: scope.maxDepth,
        line: scope.startLine,
        deepestPath: [...scope.deepestPath],
        isCallback: scope.isCallback,
      });
    }
  }

  private enterNestingLevel(
    node: ts.Node,
    nestingInfo: { kind: string; description: string }
  ): void {
    const currentScope = this.getCurrentScope();
    if (!currentScope) return;

    currentScope.currentDepth++;
    const detail: NestingDetail = {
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

  private exitNestingLevel(): void {
    const currentScope = this.getCurrentScope();
    if (!currentScope) return;

    currentScope.currentDepth--;
    currentScope.currentPath.pop();
  }

  private getCurrentScope(): FunctionScope | null {
    if (this.scopeStack.length > 0) {
      return this.scopeStack[this.scopeStack.length - 1];
    }
    return null;
  }

  private getFunctionName(node: ts.FunctionLikeDeclaration): string {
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

  private getLineNumber(pos: number): number {
    if (!this.sourceFile) return 0;
    return this.sourceFile.getLineAndCharacterOfPosition(pos).line + 1;
  }
}

export function calculateNestingDepth(
  sourceFile: ts.SourceFile
): NestingDepthResult[] {
  const visitor = new NestingDepthVisitor();
  return visitor.analyze(sourceFile);
}

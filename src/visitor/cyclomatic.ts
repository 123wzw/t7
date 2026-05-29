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

interface FunctionScope {
  name: string;
  complexity: number;
  startLine: number;
  details: ComplexityDetail[];
  isCallback: boolean;
}

export class CyclomaticComplexityVisitor {
  private results: CyclomaticComplexityResult[] = [];
  private scopeStack: FunctionScope[] = [];
  private sourceFile: ts.SourceFile | null = null;

  analyze(sourceFile: ts.SourceFile): CyclomaticComplexityResult[] {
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
      this.checkNodeForComplexity(node);
      ts.forEachChild(node, (child) => this.visit(child));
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

  private enterFunction(node: ts.FunctionLikeDeclaration): void {
    const functionName = this.getFunctionName(node);
    const startLine = this.getLineNumber(node.getStart());
    const isCallback = this.isCallbackFunction(node);

    const scope: FunctionScope = {
      name: functionName,
      complexity: 1,
      startLine: startLine,
      details: [],
      isCallback,
    };

    this.scopeStack.push(scope);
  }

  private exitFunction(): void {
    if (this.scopeStack.length > 0) {
      const scope = this.scopeStack.pop()!;
      this.results.push({
        functionName: scope.name,
        complexity: scope.complexity,
        line: scope.startLine,
        details: [...scope.details],
        isCallback: scope.isCallback,
      });
    }
  }

  private flushRemainingScopes(): void {
    while (this.scopeStack.length > 0) {
      const scope = this.scopeStack.pop()!;
      this.results.push({
        functionName: scope.name,
        complexity: scope.complexity,
        line: scope.startLine,
        details: [...scope.details],
        isCallback: scope.isCallback,
      });
    }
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

  private getCurrentScope(): FunctionScope | null {
    if (this.scopeStack.length > 0) {
      return this.scopeStack[this.scopeStack.length - 1];
    }
    return null;
  }

  private addComplexity(kind: string, node: ts.Node, description: string): void {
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

  private checkNodeForComplexity(node: ts.Node): void {
    if (!this.getCurrentScope()) return;

    switch (node.kind) {
      case ts.SyntaxKind.IfStatement:
        this.handleIfStatement(node as ts.IfStatement);
        break;
      case ts.SyntaxKind.SwitchStatement:
        this.handleSwitchStatement(node as ts.SwitchStatement);
        break;
      case ts.SyntaxKind.CatchClause:
        this.addComplexity('CatchClause', node, 'try/catch 块');
        break;
      case ts.SyntaxKind.ConditionalExpression:
        this.addComplexity('ConditionalExpression', node, '三元运算符 ?:');
        break;
      case ts.SyntaxKind.BinaryExpression:
        this.handleBinaryExpression(node as ts.BinaryExpression);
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
        this.handleCallExpression(node as ts.CallExpression);
        break;
      case ts.SyntaxKind.PropertyAccessExpression:
        this.handlePropertyAccess(node as ts.PropertyAccessExpression);
        break;
      case ts.SyntaxKind.ElementAccessExpression:
        this.handleElementAccess(node as ts.ElementAccessExpression);
        break;
    }
  }

  private handleIfStatement(node: ts.IfStatement): void {
    this.addComplexity('IfStatement', node, 'if 条件判断');
    if (node.elseStatement && ts.isIfStatement(node.elseStatement)) {
      this.addComplexity('ElseIf', node.elseStatement, 'else if 分支');
    } else if (node.elseStatement) {
      this.addComplexity('Else', node.elseStatement, 'else 分支');
    }
  }

  private handleSwitchStatement(node: ts.SwitchStatement): void {
    this.addComplexity('SwitchStatement', node, 'switch 语句');
    for (const clause of node.caseBlock.clauses) {
      if (ts.isCaseClause(clause)) {
        this.addComplexity('CaseClause', clause, `case 分支`);
      } else if (ts.isDefaultClause(clause)) {
        this.addComplexity('DefaultClause', clause, 'default 分支');
      }
    }
  }

  private handleBinaryExpression(node: ts.BinaryExpression): void {
    if (
      node.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken ||
      node.operatorToken.kind === ts.SyntaxKind.BarBarToken
    ) {
      const op = node.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken ? '&&' : '||';
      this.addComplexity(
        'LogicalOperator',
        node,
        `逻辑运算符 ${op}`
      );
    }
  }

  private handleCallExpression(node: ts.CallExpression): void {
    if (ts.isOptionalChain(node.expression)) {
      this.addComplexity('OptionalChain', node, '可选链调用 ?.()');
    }
  }

  private handlePropertyAccess(node: ts.PropertyAccessExpression): void {
    if (node.questionDotToken) {
      this.addComplexity('OptionalChain', node, '可选链访问 ?.');
    }
  }

  private handleElementAccess(node: ts.ElementAccessExpression): void {
    if (node.questionDotToken) {
      this.addComplexity('OptionalChain', node, '可选链元素访问 ?.[]');
    }
  }
}

export function calculateCyclomaticComplexity(
  sourceFile: ts.SourceFile
): CyclomaticComplexityResult[] {
  const visitor = new CyclomaticComplexityVisitor();
  return visitor.analyze(sourceFile);
}

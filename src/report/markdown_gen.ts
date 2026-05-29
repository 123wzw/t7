import { CyclomaticComplexityResult } from '../visitor/cyclomatic';
import { NestingDepthResult } from '../visitor/nesting_depth';
import { GitBlameInfo, getGitBlame, formatBlameInfo, formatBlameShort, GitBlameCache, isGitRepository } from '../git/blame';

export interface FileAnalysisResult {
  filePath: string;
  cyclomaticResults: CyclomaticComplexityResult[];
  nestingResults: NestingDepthResult[];
}

export interface AnalysisReport {
  files: FileAnalysisResult[];
  totalFiles: number;
  totalFunctions: number;
  avgCyclomaticComplexity: number;
  maxCyclomaticComplexity: number;
  avgNestingDepth: number;
  maxNestingDepth: number;
  highRiskFunctions: HighRiskFunction[];
  gitAvailable: boolean;
}

export interface HighRiskFunction {
  filePath: string;
  functionName: string;
  line: number;
  cyclomaticComplexity: number;
  nestingDepth: number;
  riskLevel: 'high' | 'medium' | 'low';
  isCallback: boolean;
  blame?: GitBlameInfo | null;
}

const COMPLEXITY_THRESHOLD = {
  HIGH: 10,
  MEDIUM: 5,
};

const NESTING_THRESHOLD = {
  HIGH: 4,
  MEDIUM: 2,
};

export function generateReport(analysisResults: FileAnalysisResult[], enableBlame = true): AnalysisReport {
  let totalFunctions = 0;
  let totalComplexity = 0;
  let totalNesting = 0;
  let maxComplexity = 0;
  let maxNesting = 0;
  const highRiskFunctions: HighRiskFunction[] = [];
  const blameCache: GitBlameCache = {};
  let gitAvailable = false;

  if (enableBlame && analysisResults.length > 0) {
    gitAvailable = isGitRepository(analysisResults[0].filePath);
  }

  for (const file of analysisResults) {
    const funcMap = new Map<string, { cyclomatic: CyclomaticComplexityResult; nesting: NestingDepthResult | undefined }>();

    for (const cr of file.cyclomaticResults) {
      funcMap.set(cr.functionName + ':' + cr.line, { cyclomatic: cr, nesting: undefined });
      totalFunctions++;
      totalComplexity += cr.complexity;
      if (cr.complexity > maxComplexity) {
        maxComplexity = cr.complexity;
      }
    }

    for (const nr of file.nestingResults) {
      const key = nr.functionName + ':' + nr.line;
      const existing = funcMap.get(key);
      if (existing) {
        existing.nesting = nr;
      }
      totalNesting += nr.maxDepth;
      if (nr.maxDepth > maxNesting) {
        maxNesting = nr.maxDepth;
      }
    }

    for (const [, value] of funcMap) {
      const complexity = value.cyclomatic.complexity;
      const nesting = value.nesting?.maxDepth || 0;
      const isCallback = value.cyclomatic.isCallback;
      const riskLevel = getRiskLevel(complexity, nesting);
      
      if (riskLevel !== 'low') {
        const blame = gitAvailable ? getGitBlame(file.filePath, value.cyclomatic.line, blameCache) : undefined;
        highRiskFunctions.push({
          filePath: file.filePath,
          functionName: value.cyclomatic.functionName,
          line: value.cyclomatic.line,
          cyclomaticComplexity: complexity,
          nestingDepth: nesting,
          riskLevel,
          isCallback,
          blame,
        });
      }
    }
  }

  highRiskFunctions.sort((a, b) => {
    const riskOrder = { high: 0, medium: 1, low: 2 };
    if (riskOrder[a.riskLevel] !== riskOrder[b.riskLevel]) {
      return riskOrder[a.riskLevel] - riskOrder[b.riskLevel];
    }
    return (a.isCallback ? 1 : 0) - (b.isCallback ? 1 : 0);
  });

  return {
    files: analysisResults,
    totalFiles: analysisResults.length,
    totalFunctions,
    avgCyclomaticComplexity: totalFunctions > 0 ? totalComplexity / totalFunctions : 0,
    maxCyclomaticComplexity: maxComplexity,
    avgNestingDepth: totalFunctions > 0 ? totalNesting / totalFunctions : 0,
    maxNestingDepth: maxNesting,
    highRiskFunctions,
    gitAvailable,
  };
}

function getRiskLevel(complexity: number, nesting: number): 'high' | 'medium' | 'low' {
  if (complexity >= COMPLEXITY_THRESHOLD.HIGH || nesting >= NESTING_THRESHOLD.HIGH) {
    return 'high';
  }
  if (complexity >= COMPLEXITY_THRESHOLD.MEDIUM || nesting >= NESTING_THRESHOLD.MEDIUM) {
    return 'medium';
  }
  return 'low';
}

export function generateMarkdownReport(report: AnalysisReport): string {
  const lines: string[] = [];

  lines.push('# TypeScript 代码复杂度分析报告');
  lines.push('');
  lines.push(`> 生成时间: ${new Date().toLocaleString('zh-CN')}`);
  lines.push('');

  lines.push('## 📊 总览');
  lines.push('');
  lines.push('| 指标 | 值 |');
  lines.push('| --- | --- |');
  lines.push(`| 分析文件数 | ${report.totalFiles} |`);
  lines.push(`| 函数总数 | ${report.totalFunctions} |`);
  lines.push(`| 平均圈复杂度 | ${report.avgCyclomaticComplexity.toFixed(2)} |`);
  lines.push(`| 最大圈复杂度 | ${report.maxCyclomaticComplexity} |`);
  lines.push(`| 平均嵌套深度 | ${report.avgNestingDepth.toFixed(2)} |`);
  lines.push(`| 最大嵌套深度 | ${report.maxNestingDepth} |`);
  lines.push(`| 高风险函数数 | ${report.highRiskFunctions.filter(f => f.riskLevel === 'high').length} |`);
  lines.push(`| 中风险函数数 | ${report.highRiskFunctions.filter(f => f.riskLevel === 'medium').length} |`);
  lines.push('');

  lines.push('## ⚠️ 风险函数');
  lines.push('');
  if (report.highRiskFunctions.length === 0) {
    lines.push('✅ 未发现高/中风险函数，代码质量良好！');
    lines.push('');
  } else {
    const hasBlame = report.gitAvailable && report.highRiskFunctions.some(f => f.blame !== undefined);
    if (hasBlame) {
      lines.push('| 风险等级 | 类型 | 文件 | 函数 | 行号 | 圈复杂度 | 嵌套深度 | 最后修改者 | 修改时间 |');
      lines.push('| --- | --- | --- | --- | --- | --- | --- | --- | --- |');
      for (const func of report.highRiskFunctions) {
        const riskIcon = func.riskLevel === 'high' ? '🔴 高' : '🟡 中';
        const funcType = func.isCallback ? '📌 回调' : '🏛️  顶层';
        const fileName = func.filePath.split(/[\\/]/).pop() || func.filePath;
        const author = func.blame ? func.blame.author : '-';
        const date = func.blame ? func.blame.date : '-';
        lines.push(`| ${riskIcon} | ${funcType} | \`${fileName}\` | \`${func.functionName}\` | ${func.line} | ${func.cyclomaticComplexity} | ${func.nestingDepth} | ${author} | ${date} |`);
      }
    } else {
      lines.push('| 风险等级 | 类型 | 文件 | 函数 | 行号 | 圈复杂度 | 嵌套深度 |');
      lines.push('| --- | --- | --- | --- | --- | --- | --- |');
      for (const func of report.highRiskFunctions) {
        const riskIcon = func.riskLevel === 'high' ? '🔴 高' : '🟡 中';
        const funcType = func.isCallback ? '📌 回调' : '🏛️  顶层';
        const fileName = func.filePath.split(/[\\/]/).pop() || func.filePath;
        lines.push(`| ${riskIcon} | ${funcType} | \`${fileName}\` | \`${func.functionName}\` | ${func.line} | ${func.cyclomaticComplexity} | ${func.nestingDepth} |`);
      }
    }
    lines.push('');
  }

  lines.push('## 📁 文件详情');
  lines.push('');
  for (const file of report.files) {
    const fileName = file.filePath.split(/[\\/]/).pop() || file.filePath;
    lines.push(`### \`${fileName}\``);
    lines.push('');
    lines.push(`> 文件路径: \`${file.filePath}\``);
    lines.push('');

    if (file.cyclomaticResults.length === 0 && file.nestingResults.length === 0) {
      lines.push('> 该文件未检测到函数定义。');
      lines.push('');
      continue;
    }

    const topLevelFuncs = file.cyclomaticResults.filter(f => !f.isCallback);
    const callbackFuncs = file.cyclomaticResults.filter(f => f.isCallback);

    if (topLevelFuncs.length > 0) {
      lines.push('#### 🔝 顶层函数 - 圈复杂度分析');
      lines.push('');
      lines.push('| 函数名 | 行号 | 圈复杂度 | 复杂度构成 |');
      lines.push('| --- | --- | --- | --- |');
      for (const cr of topLevelFuncs) {
        const details = cr.details.length > 0
          ? cr.details.map(d => `\`${d.description}\`(${d.line})`).join(', ')
          : '基础复杂度';
        lines.push(`| \`${cr.functionName}\` | ${cr.line} | **${cr.complexity}** | ${details} |`);
      }
      lines.push('');
    }

    if (callbackFuncs.length > 0) {
      lines.push('#### 📌 回调函数 - 圈复杂度分析');
      lines.push('');
      lines.push('| 函数名 | 行号 | 圈复杂度 | 复杂度构成 |');
      lines.push('| --- | --- | --- | --- |');
      for (const cr of callbackFuncs) {
        const details = cr.details.length > 0
          ? cr.details.map(d => `\`${d.description}\`(${d.line})`).join(', ')
          : '基础复杂度';
        lines.push(`| \`${cr.functionName}\` | ${cr.line} | **${cr.complexity}** | ${details} |`);
      }
      lines.push('');
    }

    const topLevelNesting = file.nestingResults.filter(f => !f.isCallback);
    const callbackNesting = file.nestingResults.filter(f => f.isCallback);

    if (topLevelNesting.length > 0) {
      lines.push('#### 🔝 顶层函数 - 嵌套深度分析');
      lines.push('');
      lines.push('| 函数名 | 行号 | 最大嵌套深度 | 最深嵌套路径 |');
      lines.push('| --- | --- | --- | --- |');
      for (const nr of topLevelNesting) {
        const path = nr.deepestPath.length > 0
          ? nr.deepestPath.map(d => `\`${d.description}\`(${d.line})`).join(' → ')
          : '无嵌套';
        lines.push(`| \`${nr.functionName}\` | ${nr.line} | **${nr.maxDepth}** | ${path} |`);
      }
      lines.push('');
    }

    if (callbackNesting.length > 0) {
      lines.push('#### 📌 回调函数 - 嵌套深度分析');
      lines.push('');
      lines.push('| 函数名 | 行号 | 最大嵌套深度 | 最深嵌套路径 |');
      lines.push('| --- | --- | --- | --- |');
      for (const nr of callbackNesting) {
        const path = nr.deepestPath.length > 0
          ? nr.deepestPath.map(d => `\`${d.description}\`(${d.line})`).join(' → ')
          : '无嵌套';
        lines.push(`| \`${nr.functionName}\` | ${nr.line} | **${nr.maxDepth}** | ${path} |`);
      }
      lines.push('');
    }

    if (report.gitAvailable) {
      const allFuncs = [...file.cyclomaticResults];
      const blamedFuncs = allFuncs
        .map(f => ({ func: f, blame: getGitBlame(file.filePath, f.line) }))
        .filter(x => x.blame !== null);

      if (blamedFuncs.length > 0) {
        lines.push('#### 🔍 Git Blame 关联');
        lines.push('');
        lines.push('| 函数名 | 行号 | 最后修改者 | 邮箱 | 修改时间 | 提交信息 |');
        lines.push('| --- | --- | --- | --- | --- | --- |');
        for (const { func, blame } of blamedFuncs) {
          if (blame) {
            const shortCommit = blame.commit ? blame.commit.slice(0, 7) : '-';
            const summary = blame.summary && blame.summary.length > 40
              ? blame.summary.slice(0, 40) + '...'
              : (blame.summary || '-');
            lines.push(`| \`${func.functionName}\` | ${func.line} | **${blame.author}** | ${blame.email} | ${blame.date} | \`${shortCommit}\` ${summary} |`);
          }
        }
        lines.push('');
      }
    }
  }

  lines.push('## 📖 评估标准');
  lines.push('');
  lines.push('### 圈复杂度');
  lines.push('- `1-4`: 低复杂度，代码结构清晰');
  lines.push('- `5-9`: 中等复杂度，建议关注');
  lines.push('- `10+`: 高复杂度，建议重构');
  lines.push('');
  lines.push('### 嵌套深度');
  lines.push('- `1`: 无嵌套，结构良好');
  lines.push('- `2-3`: 中等嵌套，可接受');
  lines.push('- `4+`: 深层嵌套，建议重构');
  lines.push('');
  lines.push('### 复杂度构成说明');
  lines.push('- `if/else`: 条件判断分支');
  lines.push('- `switch`: switch 语句及 case 分支');
  lines.push('- `try/catch`: 异常处理块');
  lines.push('- `?.`: 可选链访问');
  lines.push('- `&&/||`: 逻辑运算符');
  lines.push('- `?:`: 三元运算符');
  lines.push('- `for/while`: 循环语句');
  lines.push('');

  return lines.join('\n');
}

export function generateConsoleSummary(report: AnalysisReport): string {
  const lines: string[] = [];
  
  lines.push('=== TypeScript 代码复杂度分析 ===');
  lines.push(`分析文件: ${report.totalFiles} 个`);
  lines.push(`函数总数: ${report.totalFunctions} 个`);
  lines.push(`平均圈复杂度: ${report.avgCyclomaticComplexity.toFixed(2)} (最高: ${report.maxCyclomaticComplexity})`);
  lines.push(`平均嵌套深度: ${report.avgNestingDepth.toFixed(2)} (最高: ${report.maxNestingDepth})`);
  
  if (report.highRiskFunctions.length > 0) {
    lines.push('');
    lines.push('⚠️  发现风险函数:');
    for (const func of report.highRiskFunctions.slice(0, 10)) {
      const risk = func.riskLevel === 'high' ? '🔴' : '🟡';
      const funcType = func.isCallback ? '📌回调' : '🏛️顶层';
      const fileName = func.filePath.split(/[\\/]/).pop();
      let blameStr = '';
      if (func.blame) {
        blameStr = ` 👤 ${func.blame.author} (${func.blame.date})`;
      }
      lines.push(`  ${risk} ${funcType} ${func.functionName} (${fileName}:${func.line}) - 复杂度:${func.cyclomaticComplexity} 嵌套:${func.nestingDepth}${blameStr}`);
    }
    if (report.highRiskFunctions.length > 10) {
      lines.push(`  ... 还有 ${report.highRiskFunctions.length - 10} 个风险函数`);
    }
  } else {
    lines.push('');
    lines.push('✅ 代码质量良好，未发现高风险函数！');
  }
  
  return lines.join('\n');
}

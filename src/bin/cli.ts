#!/usr/bin/env node

import * as fs from 'fs';
import * as path from 'path';
import * as ts from 'typescript';
import { Command } from 'commander';
import { calculateCyclomaticComplexity } from '../visitor/cyclomatic';
import { calculateNestingDepth } from '../visitor/nesting_depth';
import {
  FileAnalysisResult,
  generateReport,
  generateMarkdownReport,
  generateConsoleSummary,
  AnalysisReport,
} from '../report/markdown_gen';

interface CliOptions {
  output?: string;
  format: 'console' | 'markdown' | 'json';
  complexityThreshold: number;
  nestingThreshold: number;
  recursive: boolean;
  failOnHighRisk: boolean;
  blame: boolean;
}

const program = new Command();

program
  .name('ts-complexity-lint')
  .description('TypeScript 代码复杂度分析工具')
  .version('1.0.0')
  .argument('<files...>', '要分析的 TypeScript 文件或目录路径')
  .option('-o, --output <path>', '输出报告文件路径 (默认: 控制台输出)')
  .option(
    '-f, --format <format>',
    '输出格式: console, markdown, json (默认: console)',
    'console'
  )
  .option(
    '-c, --complexity-threshold <number>',
    '圈复杂度高风险阈值 (默认: 10)',
    (value) => parseInt(value, 10),
    10
  )
  .option(
    '-n, --nesting-threshold <number>',
    '嵌套深度高风险阈值 (默认: 4)',
    (value) => parseInt(value, 10),
    4
  )
  .option('-r, --recursive', '递归扫描目录下的所有 .ts 文件', true)
  .option('--fail-on-high-risk', '发现高风险函数时以非零状态码退出', false)
  .option('--blame', '关联 Git Blame 信息 (默认开启)', true)
  .option('--no-blame', '禁用 Git Blame 关联')
  .action((files: string[], options: CliOptions) => {
    runAnalysis(files, options);
  });

program.parse(process.argv);

function runAnalysis(filePaths: string[], options: CliOptions): void {
  try {
    const tsFiles = collectTypeScriptFiles(filePaths, options.recursive);

    if (tsFiles.length === 0) {
      console.error('❌ 未找到任何 TypeScript 文件');
      process.exit(1);
    }

    console.log(`🔍 正在分析 ${tsFiles.length} 个文件...\n`);

    const analysisResults: FileAnalysisResult[] = [];

    for (const file of tsFiles) {
      try {
        const result = analyzeFile(file);
        analysisResults.push(result);
        console.log(`  ✅ ${path.relative(process.cwd(), file)}`);
      } catch (err) {
        console.error(`  ❌ ${path.relative(process.cwd(), file)}: ${(err as Error).message}`);
      }
    }

    console.log('');

    const report = generateReport(analysisResults, options.blame);
    outputReport(report, options);

    if (options.blame && !report.gitAvailable) {
      console.warn('⚠️  当前目录不是 Git 仓库，Git Blame 信息不可用');
    }

    if (options.failOnHighRisk && report.highRiskFunctions.some(f => f.riskLevel === 'high')) {
      process.exit(1);
    }
  } catch (err) {
    console.error(`❌ 分析失败: ${(err as Error).message}`);
    process.exit(1);
  }
}

function collectTypeScriptFiles(paths: string[], recursive: boolean): string[] {
  const result: string[] = [];
  const seen = new Set<string>();

  for (const p of paths) {
    const absolutePath = path.resolve(p);
    if (!fs.existsSync(absolutePath)) {
      console.warn(`⚠️  路径不存在: ${p}`);
      continue;
    }

    const stat = fs.statSync(absolutePath);
    if (stat.isFile()) {
      if (isTypeScriptFile(absolutePath) && !seen.has(absolutePath)) {
        seen.add(absolutePath);
        result.push(absolutePath);
      }
    } else if (stat.isDirectory()) {
      const files = recursive
        ? walkDirectory(absolutePath)
        : fs
            .readdirSync(absolutePath)
            .map((f) => path.join(absolutePath, f))
            .filter((f) => fs.statSync(f).isFile() && isTypeScriptFile(f));

      for (const file of files) {
        if (!seen.has(file)) {
          seen.add(file);
          result.push(file);
        }
      }
    }
  }

  return result;
}

function walkDirectory(dir: string): string[] {
  const result: string[] = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });

  for (const entry of entries) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name.startsWith('.')) {
      continue;
    }

    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      result.push(...walkDirectory(fullPath));
    } else if (entry.isFile() && isTypeScriptFile(fullPath)) {
      result.push(fullPath);
    }
  }

  return result;
}

function isTypeScriptFile(filePath: string): boolean {
  const ext = path.extname(filePath).toLowerCase();
  return ext === '.ts' || ext === '.tsx';
}

function analyzeFile(filePath: string): FileAnalysisResult {
  const sourceCode = fs.readFileSync(filePath, 'utf-8');
  const sourceFile = ts.createSourceFile(
    filePath,
    sourceCode,
    ts.ScriptTarget.Latest,
    true
  );

  const cyclomaticResults = calculateCyclomaticComplexity(sourceFile);
  const nestingResults = calculateNestingDepth(sourceFile);

  return {
    filePath,
    cyclomaticResults,
    nestingResults,
  };
}

function outputReport(report: AnalysisReport, options: CliOptions): void {
  let outputContent: string;

  switch (options.format) {
    case 'markdown':
      outputContent = generateMarkdownReport(report);
      break;
    case 'json':
      outputContent = JSON.stringify(report, null, 2);
      break;
    case 'console':
    default:
      outputContent = generateConsoleSummary(report);
      break;
  }

  if (options.output) {
    const outputPath = path.resolve(options.output);
    const outputDir = path.dirname(outputPath);
    
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }
    
    fs.writeFileSync(outputPath, outputContent, 'utf-8');
    console.log(`📄 报告已生成: ${path.relative(process.cwd(), outputPath)}`);
  } else {
    console.log(outputContent);
  }
}

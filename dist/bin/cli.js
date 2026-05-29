#!/usr/bin/env node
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
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const ts = __importStar(require("typescript"));
const commander_1 = require("commander");
const cyclomatic_1 = require("../visitor/cyclomatic");
const nesting_depth_1 = require("../visitor/nesting_depth");
const markdown_gen_1 = require("../report/markdown_gen");
const program = new commander_1.Command();
program
    .name('ts-complexity-lint')
    .description('TypeScript 代码复杂度分析工具')
    .version('1.0.0')
    .argument('<files...>', '要分析的 TypeScript 文件或目录路径')
    .option('-o, --output <path>', '输出报告文件路径 (默认: 控制台输出)')
    .option('-f, --format <format>', '输出格式: console, markdown, json (默认: console)', 'console')
    .option('-c, --complexity-threshold <number>', '圈复杂度高风险阈值 (默认: 10)', (value) => parseInt(value, 10), 10)
    .option('-n, --nesting-threshold <number>', '嵌套深度高风险阈值 (默认: 4)', (value) => parseInt(value, 10), 4)
    .option('-r, --recursive', '递归扫描目录下的所有 .ts 文件', true)
    .option('--fail-on-high-risk', '发现高风险函数时以非零状态码退出', false)
    .option('--blame', '关联 Git Blame 信息 (默认开启)', true)
    .option('--no-blame', '禁用 Git Blame 关联')
    .action((files, options) => {
    runAnalysis(files, options);
});
program.parse(process.argv);
function runAnalysis(filePaths, options) {
    try {
        const tsFiles = collectTypeScriptFiles(filePaths, options.recursive);
        if (tsFiles.length === 0) {
            console.error('❌ 未找到任何 TypeScript 文件');
            process.exit(1);
        }
        console.log(`🔍 正在分析 ${tsFiles.length} 个文件...\n`);
        const analysisResults = [];
        for (const file of tsFiles) {
            try {
                const result = analyzeFile(file);
                analysisResults.push(result);
                console.log(`  ✅ ${path.relative(process.cwd(), file)}`);
            }
            catch (err) {
                console.error(`  ❌ ${path.relative(process.cwd(), file)}: ${err.message}`);
            }
        }
        console.log('');
        const report = (0, markdown_gen_1.generateReport)(analysisResults, options.blame);
        outputReport(report, options);
        if (options.blame && !report.gitAvailable) {
            console.warn('⚠️  当前目录不是 Git 仓库，Git Blame 信息不可用');
        }
        if (options.failOnHighRisk && report.highRiskFunctions.some(f => f.riskLevel === 'high')) {
            process.exit(1);
        }
    }
    catch (err) {
        console.error(`❌ 分析失败: ${err.message}`);
        process.exit(1);
    }
}
function collectTypeScriptFiles(paths, recursive) {
    const result = [];
    const seen = new Set();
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
        }
        else if (stat.isDirectory()) {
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
function walkDirectory(dir) {
    const result = [];
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
        if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name.startsWith('.')) {
            continue;
        }
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            result.push(...walkDirectory(fullPath));
        }
        else if (entry.isFile() && isTypeScriptFile(fullPath)) {
            result.push(fullPath);
        }
    }
    return result;
}
function isTypeScriptFile(filePath) {
    const ext = path.extname(filePath).toLowerCase();
    return ext === '.ts' || ext === '.tsx';
}
function analyzeFile(filePath) {
    const sourceCode = fs.readFileSync(filePath, 'utf-8');
    const sourceFile = ts.createSourceFile(filePath, sourceCode, ts.ScriptTarget.Latest, true);
    const cyclomaticResults = (0, cyclomatic_1.calculateCyclomaticComplexity)(sourceFile);
    const nestingResults = (0, nesting_depth_1.calculateNestingDepth)(sourceFile);
    return {
        filePath,
        cyclomaticResults,
        nestingResults,
    };
}
function outputReport(report, options) {
    let outputContent;
    switch (options.format) {
        case 'markdown':
            outputContent = (0, markdown_gen_1.generateMarkdownReport)(report);
            break;
        case 'json':
            outputContent = JSON.stringify(report, null, 2);
            break;
        case 'console':
        default:
            outputContent = (0, markdown_gen_1.generateConsoleSummary)(report);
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
    }
    else {
        console.log(outputContent);
    }
}
//# sourceMappingURL=cli.js.map
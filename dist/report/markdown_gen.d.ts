import { CyclomaticComplexityResult } from '../visitor/cyclomatic';
import { NestingDepthResult } from '../visitor/nesting_depth';
import { GitBlameInfo } from '../git/blame';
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
export declare function generateReport(analysisResults: FileAnalysisResult[], enableBlame?: boolean): AnalysisReport;
export declare function generateMarkdownReport(report: AnalysisReport): string;
export declare function generateConsoleSummary(report: AnalysisReport): string;
//# sourceMappingURL=markdown_gen.d.ts.map
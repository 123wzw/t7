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
exports.getGitBlame = getGitBlame;
exports.isGitRepository = isGitRepository;
exports.formatBlameInfo = formatBlameInfo;
exports.formatBlameShort = formatBlameShort;
const child_process_1 = require("child_process");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
function getGitBlame(filePath, lineNumber, cache) {
    if (cache && cache[filePath] && cache[filePath][lineNumber] !== undefined) {
        return cache[filePath][lineNumber];
    }
    const absolutePath = path.resolve(filePath);
    const fileDir = path.dirname(absolutePath);
    const fileName = path.basename(absolutePath);
    try {
        const result = (0, child_process_1.execSync)(`git blame --line-porcelain "${fileName}"`, {
            cwd: fileDir,
            encoding: 'utf-8',
            timeout: 10000,
            stdio: ['pipe', 'pipe', 'ignore'],
        });
        const parsed = parseFullPorcelainOutput(result);
        if (cache) {
            cache[filePath] = parsed;
        }
        return parsed[lineNumber] || null;
    }
    catch (err) {
        if (cache) {
            cache[filePath] = cache[filePath] || {};
        }
        return null;
    }
}
function parseFullPorcelainOutput(output) {
    const result = {};
    const blocks = output.split(/(?=^[a-f0-9]{40}\s)/m);
    for (const block of blocks) {
        if (!block.trim())
            continue;
        const info = {};
        let lineNumber = null;
        const lines = block.split('\n');
        for (const line of lines) {
            if (line.startsWith('author ')) {
                info.author = line.slice('author '.length).trim();
            }
            else if (line.startsWith('author-mail ')) {
                info.email = line.slice('author-mail '.length).trim().replace(/[<>]/g, '');
            }
            else if (line.startsWith('author-time ')) {
                const timestamp = parseInt(line.slice('author-time '.length).trim(), 10);
                if (!isNaN(timestamp)) {
                    info.date = new Date(timestamp * 1000).toLocaleString('zh-CN');
                }
            }
            else if (line.startsWith('summary ')) {
                info.summary = line.slice('summary '.length).trim();
            }
            else if (/^[a-f0-9]{40}\s+\d+\s+(\d+)/.test(line)) {
                const match = line.match(/^[a-f0-9]{40}\s+\d+\s+(\d+)/);
                if (match) {
                    lineNumber = parseInt(match[1], 10);
                    info.commit = line.split(/\s/)[0];
                }
            }
        }
        if (lineNumber !== null && info.author && info.date) {
            result[lineNumber] = info;
        }
    }
    return result;
}
function isGitRepository(filePath) {
    try {
        const absolutePath = path.resolve(filePath);
        const stat = fs.statSync(absolutePath);
        const fileDir = stat.isDirectory() ? absolutePath : path.dirname(absolutePath);
        (0, child_process_1.execSync)('git rev-parse --is-inside-work-tree', {
            cwd: fileDir,
            encoding: 'utf-8',
            timeout: 2000,
            stdio: ['pipe', 'pipe', 'ignore'],
        });
        return true;
    }
    catch (err) {
        return false;
    }
}
function formatBlameInfo(info) {
    if (!info)
        return 'N/A';
    return `${info.author} (${info.date})`;
}
function formatBlameShort(info) {
    if (!info)
        return '-';
    return `${info.author} · ${info.date}`;
}
//# sourceMappingURL=blame.js.map
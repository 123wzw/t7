# TypeScript 代码复杂度分析报告

> 生成时间: 2026/5/29 09:55:44

## 📊 总览

| 指标 | 值 |
| --- | --- |
| 分析文件数 | 1 |
| 函数总数 | 8 |
| 平均圈复杂度 | 6.13 |
| 最大圈复杂度 | 12 |
| 平均嵌套深度 | 1.88 |
| 最大嵌套深度 | 5 |
| 高风险函数数 | 3 |
| 中风险函数数 | 2 |

## ⚠️ 风险函数

| 风险等级 | 类型 | 文件 | 函数 | 行号 | 圈复杂度 | 嵌套深度 | 最后修改者 | 修改时间 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 🔴 高 | 🏛️  顶层 | `sample.ts` | `processUserData` | 1 | 6 | 4 | wangzhiwei | 2026/5/29 09:54:55 |
| 🔴 高 | 🏛️  顶层 | `sample.ts` | `processOrder` | 65 | 6 | 5 | wangzhiwei | 2026/5/29 09:54:55 |
| 🔴 高 | 🏛️  顶层 | `sample.ts` | `validateOrder` | 85 | 12 | 1 | wangzhiwei | 2026/5/29 09:54:55 |
| 🟡 中 | 🏛️  顶层 | `sample.ts` | `calculateScore` | 19 | 8 | 2 | wangzhiwei | 2026/5/29 09:54:55 |
| 🟡 中 | 🏛️  顶层 | `sample.ts` | `handleAction` | 33 | 8 | 3 | wangzhiwei | 2026/5/29 09:54:55 |

## 📁 文件详情

### `sample.ts`

> 文件路径: `D:\桌面\biaozhu\bbiaozhun\t7\test\sample.ts`

#### 🔝 顶层函数 - 圈复杂度分析

| 函数名 | 行号 | 圈复杂度 | 复杂度构成 |
| --- | --- | --- | --- |
| `processUserData` | 1 | **6** | `if 条件判断`(4), `if 条件判断`(5), `if 条件判断`(6), `if 条件判断`(7), `else 分支`(9) |
| `calculateScore` | 19 | **8** | `if 条件判断`(22), `else if 分支`(24), `逻辑运算符 ||`(22), `逻辑运算符 &&`(22), `if 条件判断`(24), `else 分支`(26), `三元运算符 ?:`(30) |
| `handleAction` | 33 | **8** | `switch 语句`(35), `case 分支`(36), `case 分支`(38), `case 分支`(40), `case 分支`(42), `default 分支`(44), `try/catch 块`(47) |
| `getUserName` | 52 | **3** | `可选链访问 ?.`(53), `可选链访问 ?.`(53) |
| `getFirstItem` | 56 | **3** | `可选链访问 ?.`(57), `可选链元素访问 ?.[]`(57) |
| `executeCommand` | 60 | **3** | `可选链调用 ?.()`(61), `可选链访问 ?.`(61) |
| `processOrder` | 65 | **6** | `for 循环`(68), `for...in 循环`(71), `if 条件判断`(72), `for...of 循环`(73), `if 条件判断`(74) |
| `validateOrder` | 85 | **12** | `if 条件判断`(86), `if 条件判断`(87), `if 条件判断`(88), `逻辑运算符 ||`(88), `if 条件判断`(89), `if 条件判断`(90), `if 条件判断`(91), `if 条件判断`(92), `if 条件判断`(93), `if 条件判断`(94), `if 条件判断`(95) |

#### 🔝 顶层函数 - 嵌套深度分析

| 函数名 | 行号 | 最大嵌套深度 | 最深嵌套路径 |
| --- | --- | --- | --- |
| `processUserData` | 1 | **4** | `if 语句`(4) → `if 语句`(5) → `if 语句`(6) → `if 语句`(7) |
| `calculateScore` | 19 | **2** | `if 语句`(22) → `if 语句`(24) |
| `handleAction` | 33 | **3** | `try 语句`(34) → `switch 语句`(35) → `case 分支`(36) |
| `getUserName` | 52 | **0** | 无嵌套 |
| `getFirstItem` | 56 | **0** | 无嵌套 |
| `executeCommand` | 60 | **0** | 无嵌套 |
| `processOrder` | 65 | **5** | `for 循环`(68) → `for...in 循环`(71) → `if 语句`(72) → `for...of 循环`(73) → `if 语句`(74) |
| `validateOrder` | 85 | **1** | `if 语句`(86) |

#### 🔍 Git Blame 关联

| 函数名 | 行号 | 最后修改者 | 邮箱 | 修改时间 | 提交信息 |
| --- | --- | --- | --- | --- | --- |
| `processUserData` | 1 | **wangzhiwei** | 3191338320@qq.com | 2026/5/29 09:54:55 | `7bc8c75` init: ts-complexity-lint project |
| `calculateScore` | 19 | **wangzhiwei** | 3191338320@qq.com | 2026/5/29 09:54:55 | `7bc8c75` init: ts-complexity-lint project |
| `handleAction` | 33 | **wangzhiwei** | 3191338320@qq.com | 2026/5/29 09:54:55 | `7bc8c75` init: ts-complexity-lint project |
| `getUserName` | 52 | **wangzhiwei** | 3191338320@qq.com | 2026/5/29 09:54:55 | `7bc8c75` init: ts-complexity-lint project |
| `getFirstItem` | 56 | **wangzhiwei** | 3191338320@qq.com | 2026/5/29 09:54:55 | `7bc8c75` init: ts-complexity-lint project |
| `executeCommand` | 60 | **wangzhiwei** | 3191338320@qq.com | 2026/5/29 09:54:55 | `7bc8c75` init: ts-complexity-lint project |
| `processOrder` | 65 | **wangzhiwei** | 3191338320@qq.com | 2026/5/29 09:54:55 | `7bc8c75` init: ts-complexity-lint project |
| `validateOrder` | 85 | **wangzhiwei** | 3191338320@qq.com | 2026/5/29 09:54:55 | `7bc8c75` init: ts-complexity-lint project |

## 📖 评估标准

### 圈复杂度
- `1-4`: 低复杂度，代码结构清晰
- `5-9`: 中等复杂度，建议关注
- `10+`: 高复杂度，建议重构

### 嵌套深度
- `1`: 无嵌套，结构良好
- `2-3`: 中等嵌套，可接受
- `4+`: 深层嵌套，建议重构

### 复杂度构成说明
- `if/else`: 条件判断分支
- `switch`: switch 语句及 case 分支
- `try/catch`: 异常处理块
- `?.`: 可选链访问
- `&&/||`: 逻辑运算符
- `?:`: 三元运算符
- `for/while`: 循环语句

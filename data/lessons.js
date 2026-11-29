export const microLessons = {
  'ch1-kp1': {
    summary: '以太坊由账户、交易和 Gas 共同驱动',
    explanation: [
      '区块链把交易和状态变化复制到多个节点共同验证，因此不依赖单一机构保存账本。以太坊账户分为外部账户与合约账户：前者由私钥签名控制，后者由已部署的合约代码控制，两者都可以持有 ETH。',
      '外部账户发起的交易带有 nonce、收款方、金额、数据和 Gas 设置。nonce 随同一账户发出的交易递增，使节点能够识别重复交易并维护执行顺序；合约账户不能自行签名，只能被其他账户或合约调用。',
      'EVM 的每种操作都要消耗 Gas，实际费用按 gasUsed 乘以 gasPrice 计算。交易执行失败会回滚本次状态变化，但已消耗的 Gas 不退；预付而未使用的 Gas 会退回，付费机制也限制了无限循环。'
    ],
    why: '账户控制方式决定谁能发起动作，nonce 决定交易顺序，Gas 决定执行成本。混淆这些概念会导致重放交易、错误鉴权或合约因资源耗尽而失败，是以太坊应用设计的基本前提。',
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
contract GasBasics {
    function fee(uint256 used, uint256 price) public pure returns (uint256) {
        return used * price;
    }
    function remaining() public view returns (uint256) {
        return gasleft();
    }
}`,
    keyLines: [5, 8],
    pitfalls: [
      { mistake: '把 gasLimit 当成最终收费量，忽略实际执行用量。', fix: '按 gasUsed × gasPrice 理解费用，未用完的预付额度会退回。' },
      { mistake: '在新版代码中继续使用已经移除的 msg.gas。', fix: '使用 gasleft() 查询当前调用剩余 Gas，并控制循环规模。' }
    ],
    reviewQuestion: {
      prompt: '以太坊有几种账户，分别由什么控制？',
      answer: '外部账户由私钥控制，合约账户由代码控制。',
      explanation: '外部账户主动签名发起交易；合约账户没有私钥，只能响应调用。'
    },
    hints: {
      direction: '从谁签名发起交易、谁执行代码、资源如何计费三条线整理基础模型。',
      key: '外部账户与合约账户、nonce 防重放、gasUsed 与 gasPrice。'
    }
  },

  'ch1-kp2': {
    summary: '智能合约是按条件自动执行的链上程序',
    explanation: [
      '智能合约不是法律合同文本，而是部署在区块链上的程序。它预先写入规则和状态，当交易满足条件时由 EVM 自动执行，不需要中心化服务器逐次审批，执行结果也由网络共同验证。',
      '生命周期可概括为创建、部署、执行和销毁。创建阶段编写并编译代码，部署生成合约账户；此后用户通过交易触发函数，合约按逻辑修改状态。代码默认不能原地改写，功能调整通常需要代理等升级结构。',
      '链上执行具有确定性：同一组输入和链上状态会得到相同结果，合约不能主动访问网页或数据库。需要外部价格、随机数等数据时，必须通过预言机等明确机制输入，并考虑数据被操纵的风险。'
    ],
    why: '理解自动执行与不可随意改写，才能正确设计信任边界。把合约当成普通后台服务，随意依赖中心化数据或假设部署后可直接改代码，常会造成资金规则错误和修复困难。',
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
contract Lifecycle {
    uint256 public runs;
    constructor(uint256 start) {
        runs = start;
    }
    function run() public returns (uint256) {
        runs += 1;
        return runs;
    }
}`,
    keyLines: [5, 6, 8, 9],
    pitfalls: [
      { mistake: '把智能合约理解为需要人工逐条履约的电子合同。', fix: '把它当作部署后按预设条件执行、结果可验证的程序。' },
      { mistake: '发现漏洞后直接修改已部署合约的源代码文件。', fix: '预先设计代理升级、暂停或应急机制，并严格限制升级权限。' }
    ],
    reviewQuestion: {
      prompt: '智能合约生命周期的四个阶段是什么？',
      answer: '创建、部署、执行、销毁。',
      explanation: '代码先被创建和部署，再由调用触发执行，最后结束生命周期。'
    },
    hints: {
      direction: '按代码从编写到上链、再到被调用和结束的完整顺序梳理生命周期。',
      key: '条件触发、EVM 自动执行、部署后不可随意改写、代理升级结构。'
    }
  },

  'ch1-kp3': {
    summary: 'Solidity 编译为字节码后在 EVM 执行',
    explanation: [
      'Solidity 是面向智能合约的静态类型高级语言，源码先由编译器转换为 EVM 字节码，再部署到合约账户。它支持结构体、继承、事件和可见性等机制，适合表达资产所有权、权限与业务状态。',
      '0.8.0 起，普通算术运算默认检查溢出和下溢。例如 uint8 的最大值 255 再加 1 会抛出 Panic(0x11) 并回滚交易，因此常见整数运算不再需要为安全检查重复引入 SafeMath。',
      '0.8.x 还延续并强化了显式类型要求，早期版本用于类型推断的 var 已被移除。函数参数、返回值和局部变量都应写明类型；只有确认数学上不会越界时，才在 unchecked 块中关闭检查。'
    ],
    why: '语言最终运行在资源有限且执行不可逆的环境里，类型和溢出检查是资金正确性的第一道防线。使用旧语法或误用 unchecked，会让代码无法编译，也可能让账面余额静默失真。',
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
contract SolidityBasics {
    uint8 public count;
    function add(uint8 a, uint8 b) public pure returns (uint8) {
        return a + b;
    }
    function increment() public {
        count += 1;
    }
}`,
    keyLines: [2, 6, 8],
    pitfalls: [
      { mistake: '在 0.8.x 中使用 var 声明局部变量并依赖自动推断。', fix: '显式写出 uint256、address 等具体类型，避免沿用已移除语法。' },
      { mistake: '认为 unchecked 会增强 0.8.x 的溢出保护。', fix: 'unchecked 关闭检查并允许回绕，仅在边界可证明时使用。' }
    ],
    reviewQuestion: {
      prompt: 'Solidity 0.8.x 默认如何处理算术溢出？',
      answer: '触发 Panic 并回滚交易。',
      explanation: '0.8.0 起默认启用溢出检查，除非运算位于 unchecked 块中。'
    },
    hints: {
      direction: '先区分源码、编译产物和运行环境，再比较 0.8.x 与旧版算术行为。',
      key: 'EVM 字节码、静态类型、默认溢出检查、显式类型声明机制等。'
    }
  },

  'ch1-kp4': {
    summary: 'SPDX、pragma 与 import 组织代码',
    explanation: [
      'SPDX 注释声明源码的许可类型，例如 MIT，它帮助使用者识别复制和分发权限。pragma solidity 指定编译器版本约束，避免使用不兼容的语言特性；两者作用不同，不能互相替代。',
      'import 把其他源文件中的合约、库或接口引入当前编译单元。部署前应确认依赖来源可信、版本匹配，并移除仅用于本地调试的导入和日志语句，否则会增加攻击面与发布复杂度。',
      '源文件可以声明接口、库、抽象合约和具体合约。接口定义可调用签名，库提供可复用逻辑，合约保存状态并实现函数。合理分层能让调用关系清晰，也便于检查版本约束和符号冲突。'
    ],
    why: '文件头声明和依赖管理直接影响可复现构建。缺失 SPDX 通常只是警告，但错误版本约束或调试依赖可能改变编译结果；把比较 == 当成赋值 = 还会造成逻辑悄悄失效。',
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
interface IValue { function value() external view returns (uint256); }
contract Counter {
    uint256 public count;
    function setCount(uint256 next) public {
        count = next;
    }
}`,
    keyLines: [1, 2, 4, 9],
    pitfalls: [
      { mistake: '把 SPDX 当成编译器版本声明，或认为缺失必定编译失败。', fix: 'SPDX 管许可证，pragma 管版本；缺失 SPDX 通常只产生警告。' },
      { mistake: '主网代码保留 hardhat/console.sol 及调试日志。', fix: '部署前移除本地调试导入和日志，仅保留可信且必要的依赖。' }
    ],
    reviewQuestion: {
      prompt: 'SPDX 注释与 pragma solidity 各负责什么？',
      answer: 'SPDX 声明许可证，pragma 指定编译器版本。',
      explanation: '前者是授权信息，后者是编译兼容性约束。'
    },
    hints: {
      direction: '逐行观察文件最顶部，分别区分法律声明、版本约束和外部代码引入。',
      key: 'SPDX-License-Identifier、版本约束、import、调试依赖。'
    }
  },

  'ch1-kp5': {
    summary: '开发工具覆盖编辑、编译、测试与部署',
    explanation: [
      'Node.js 是本地运行 JavaScript 工具链的基础，NVM 用于切换 Node.js 版本。Hardhat 与 Node.js 配合，提供编译、测试、部署和调试能力，适合 JavaScript 或 TypeScript 工作流。',
      'Remix 是浏览器中的在线 IDE，无需本地安装节点即可编写、编译和部署合约，适合快速验证语法和交互。Foundry 以 Solidity 编写测试，forge-std 的 Test 基类提供断言和 vm 作弊码。',
      '工具选择应服从项目需求：教学演示可用 Remix，工程化测试可选 Hardhat 或 Foundry。无论选择哪种，都应固定版本、保存依赖锁定信息，并把本地测试网络与主网部署配置严格区分。'
    ],
    why: '错误工具链会造成依赖漂移和不可复现的部署结果。调试日志一旦进入主网会泄露信息，测试基类用错则无法获得断言能力，因此入门阶段就要建立正确的工具边界。',
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
contract ToolchainDemo {
    uint256 public value;
    constructor(uint256 initial) {
        value = initial;
    }
    function setValue(uint256 next) external {
        value = next;
    }
}`,
    keyLines: [2, 5, 6, 8],
    pitfalls: [
      { mistake: '主网合约仍导入 hardhat/console.sol 并输出调试信息。', fix: '上线前清理 console 导入和日志，保留可复现的生产依赖。' },
      { mistake: '混用不匹配的 Node.js 与框架版本，导致安装或测试失败。', fix: '用 NVM 固定 Node.js 版本，并按项目要求安装和锁定依赖。' }
    ],
    reviewQuestion: {
      prompt: 'Foundry 测试通常继承哪个基类？',
      answer: 'forge-std 提供的 Test。',
      explanation: 'Test 提供断言方法和 vm 作弊码，支持 Solidity 测试编写。'
    },
    hints: {
      direction: '按浏览器 IDE、JavaScript 工具链、Solidity 原生测试三种路线比较定位。',
      key: 'Remix、Node.js/NVM、Hardhat、Foundry 与 forge-std/Test。'
    }
  },

  'ch2-kp1': {
    summary: '合约结构分离持久状态与执行逻辑',
    explanation: [
      '状态变量声明在合约内部、函数外部，其值保存在链上存储中，交易执行完成后仍然存在。函数定义可执行逻辑，参数和局部变量只在调用期间使用，二者不能混淆，否则会误判数据是否持久。',
      '枚举用有限标签表达状态，结构体把多个字段组合成自定义类型，事件记录可被链下检索的日志。事件没有返回值，链上合约也不能像读状态变量那样读取已产生的事件。',
      '修饰符通过 _; 在函数体前后插入检查或清理逻辑，错误用于携带明确失败信息。结构清晰有助于复用，但修饰符必须真正附加到敏感函数，并把鉴权放在函数体执行之前。'
    ],
    why: '合约的持久状态、临时数据与外部日志承担不同职责。把事件当作可读存储，或让修饰符在状态修改后才鉴权，都会让安全设计在第一步就偏离实际执行模型。',
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
contract Profile {
    struct User { string name; uint256 age; }
    address public owner;
    event Updated(address indexed who, uint256 age);
    modifier onlyOwner() { require(msg.sender == owner, "not owner"); _; }
    function update(uint256 age) public onlyOwner {
        emit Updated(msg.sender, age);
    }
}`,
    keyLines: [5, 6, 8, 9, 10],
    pitfalls: [
      { mistake: '试图在合约函数中直接读取事件日志作为业务状态。', fix: '把需要链上判断的数据放入状态变量，事件只用于外部通知。' },
      { mistake: '定义 onlyOwner 后忘记添加到敏感函数上。', fix: '逐个核对管理、提款和升级入口是否实际使用权限修饰符。' }
    ],
    reviewQuestion: {
      prompt: '状态变量与事件最重要的区别是什么？',
      answer: '状态变量持久且可被合约读取，事件不可被合约读取。',
      explanation: '事件写入日志供链下检索，不是合约内部的数据存储。'
    },
    hints: {
      direction: '把声明按持久状态、类型组合、通知日志、函数逻辑和前置检查分类。',
      key: '状态变量、struct、enum、event、modifier 与自定义 error。'
    }
  },

  'ch2-kp2': {
    summary: '值类型直接保存数据并有确定默认值',
    explanation: [
      'bool 表示真假，uint 与 int 表示无符号和有符号整数，address 表示二十字节地址，bytes1 到 bytes32 是定长字节数组。值类型赋值通常按值复制，不会像引用类型那样共享底层数据位置。',
      '未显式初始化时，整数为零、布尔为 false、地址为零地址、字符串为空字符串。bytes32 固定占三十二字节，可按索引读取单字节，但长度不能改变；动态 bytes 则属于引用类型。',
      'address 保存地址但不能直接转账，只有 address payable 能调用 transfer、send 等收款能力。需要发送 ETH 时要用 payable(address) 显式转换；合约名本身也是类型，可保存同类合约实例。'
    ],
    why: '默认值和类型边界常被用来表达尚未初始化或尚未授权的状态。把零值误当有效数据、把普通地址当收款地址，或误以为定长字节能动态增长，都会引发逻辑错误和编译失败。',
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
contract Values {
    bool public ready; uint8 public count;
    int8 public temperature; address public recipient;
    bytes32 public tag;
    function configure(address to, bytes32 nextTag) external {
        ready = true; count = 255; temperature = -128;
        tag = nextTag; recipient = to;
    }
}`,
    keyLines: [5, 6, 7, 9],
    pitfalls: [
      { mistake: '直接对普通 address 调用 transfer 发送以太币。', fix: '先用 payable(address) 显式转换为 address payable，再调用转账方法。' },
      { mistake: '把 bytes32 当成长度可变的动态字节数组使用。', fix: '固定内容使用 bytes32，长度可变的数据改用 bytes 或 string。' }
    ],
    reviewQuestion: {
      prompt: 'uint256 状态变量未赋值时是多少？',
      answer: '0。',
      explanation: '整数类型的默认值为零，bool 为 false，address 为零地址。'
    },
    hints: {
      direction: '按存储方式、默认值和是否具备收款能力，各自仔细区分常见值类型。',
      key: 'bool、uint/int、address payable、bytes32、零值与定长。'
    }
  },

  'ch2-kp3': {
    summary: '引用类型必须明确存储与复制位置',
    explanation: [
      '数组、字符串、结构体和映射属于引用类型，使用时需要说明 storage、memory 或 calldata。storage 引用直接指向链上数据，修改它会持久化；memory 是执行期间的临时副本，修改后不会自动写回。',
      'calldata 保存外部调用的输入数据，适合只读参数，尤其可避免动态参数不必要的复制。返回动态字符串时通常使用 memory。把状态中的结构体复制到 memory 再修改，是“调用成功但状态没变”的常见原因。',
      'mapping 通过键直接查找值，不保存键列表，因此没有 length，也不能遍历。未设置过的键会返回值类型的默认值，例如 uint256 返回 0；需要枚举时应另存键数组，或使用事件在链下索引。'
    ],
    why: '数据位置决定修改究竟发生在链上还是临时内存中，也影响 Gas 成本。误用 memory 会让状态更新静默失效，误以为 mapping 可遍历则会写出无法编译或漏掉状态检查的代码。',
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
contract Users {
    struct User { string name; uint256 age; }
    mapping(address => User) private users;
    function setName(address who, string calldata name) external {
        users[who].name = name;
    }
    function getName(address who) external view returns (string memory) {
        return users[who].name;
    }
}`,
    keyLines: [5, 6, 7, 9],
    pitfalls: [
      { mistake: '用 User memory u = user 复制链上结构体后直接修改。', fix: '改为 storage 引用，或显式把 memory 副本的字段写回原状态。' },
      { mistake: '对 mapping 使用 length 或假设可以遍历全部键。', fix: '直接按键查询，另存键数组或通过事件在链下建立索引。' }
    ],
    reviewQuestion: {
      prompt: '修改 storage 中的结构体应使用哪种数据位置？',
      answer: 'storage。',
      explanation: 'memory 只是临时副本；storage 引用修改会写入链上状态。'
    },
    hints: {
      direction: '先判断数据是链上状态、调用输入还是临时副本，再选择位置关键字。',
      key: 'storage 持久引用、memory 临时副本、calldata 外部输入、mapping 无 length。'
    }
  },

  'ch2-kp4': {
    summary: '运算符负责计算，delete 负责恢复默认值',
    explanation: [
      '算术运算符包括加、减、乘、除、取余和幂运算，其中 ** 表示幂，例如 2 ** 3 等于 8。比较运算符产生布尔值，== 表示相等；赋值使用单个 =，两者混用会改变程序含义。',
      '位运算符 &、|、^、~、<< 和 >> 按二进制位处理整数，可用于掩码和权限标记。三元运算符根据条件选择表达式，复合赋值如 += 会先读取原值再计算并写回。',
      'delete 不是释放内存，而是把目标重置为该类型的默认值。删除动态数组会清空其长度，删除定长数组则逐项恢复默认值。0.8.x 的算术检查仍适用于删除之外的常规计算。'
    ],
    why: '运算符错误常表现为静默逻辑偏差：该赋值却只比较，或该比较却写成赋值。delete 的默认值语义也可能被误解为删除整个变量；理解这些差异是排查计数器、数组和条件分支问题的基础。',
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
contract Counter {
    uint256 public count;
    function power() public pure returns (uint256) {
        return 2 ** 3;
    }
    function increment() public { count += 1; }
    function resetIfMax() public { if (count == 100) { delete count; } }
}`,
    keyLines: [6, 8, 9],
    pitfalls: [
      { mistake: '在 if 条件中把 == 写成 =，把赋值结果当布尔值。', fix: '条件比较使用 ==，状态赋值单独使用 =，并检查类型是否匹配。' },
      { mistake: '认为 delete 只能清空动态数组，对定长数组无效。', fix: 'delete 会按类型重置默认值，也会逐项清零定长数组。' }
    ],
    reviewQuestion: {
      prompt: 'Solidity 中 2 的 3 次方应使用哪个运算符？',
      answer: '**。',
      explanation: '** 是幂运算符，^ 是按位异或运算符。'
    },
    hints: {
      direction: '按算术、比较、赋值、位运算和删除五类完整检查每个符号的语义。',
      key: '** 幂运算、== 比较、= 赋值、delete 恢复默认值。'
    }
  },

  'ch3-kp1': {
    summary: '函数签名明确参数、返回值与命名结果',
    explanation: [
      '函数由 function 关键字、名称、参数列表、可见性、状态可变性和返回列表组成。returns 用于声明返回类型，函数体需要通过 return 提供值；只写一个表达式而不 return，不会自动成为返回值。',
      'Solidity 支持一次返回多个值，例如 returns (uint256, bool)，调用方可以用元组解构接收。命名返回值相当于预先声明的局部变量，直接给它赋值后，函数正常结束时会自动返回这些值。',
      '动态参数应选择合适位置：external 函数的只读动态输入常用 calldata，memory 用于临时副本。返回变量名应表意清晰，避免与参数重名，否则代码可读性和维护成本都会下降。'
    ],
    why: '函数接口同时决定编译检查、ABI 调用格式和其他合约的集成方式。returns 与 return 混淆会导致编译失败，命名返回值漏赋值则会悄悄返回零值，在资产计算中尤其危险。',
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
contract Calc {
    function add(uint256 a, uint256 b) public pure returns (uint256 result) {
        result = a + b;
    }
    function pair(uint256 a, uint256 b) public pure returns (uint256, bool) {
        return (add(a, b), b > 0);
    }
}`,
    keyLines: [5, 6, 8],
    pitfalls: [
      { mistake: '声明 returns 后只在函数体中计算表达式而忘记返回。', fix: '显式 return 结果，或给命名返回值赋值后正常结束函数。' },
      { mistake: '接收多返回值时写成这种普通单变量赋值代码。', fix: '使用元组解构，或按顺序接收允许省略的部分返回值。' }
    ],
    reviewQuestion: {
      prompt: '命名返回值 result 只需怎样操作即可返回？',
      answer: '在函数体中给 result 赋值。',
      explanation: '命名返回值是局部变量，函数正常结束时会自动返回其值。'
    },
    hints: {
      direction: '把函数声明拆成参数、修饰信息和返回列表，再检查函数体如何产出这些值。',
      key: 'returns 声明、return 返回、命名结果变量、多返回值元组。'
    }
  },

  'ch3-kp2': {
    summary: '可见性管调用范围，可变性管状态权限',
    explanation: [
      'public 函数可被内部和外部调用，external 只能从合约外直接调用，internal 供当前合约及子合约使用，private 仅限当前合约。private 不是秘密存储，链上数据仍可被外部观察。',
      '状态可变性与可见性独立：view 可以读取链上状态但不能修改，pure 既不读也不写状态，payable 允许调用附带 ETH。普通函数收到非零 msg.value 会失败，必须显式声明 payable。',
      'external 函数的动态参数通常使用 calldata，内部调用的动态参数可使用 memory 或 storage。修饰符写错可能扩大公开入口，pure 或 view 标错则会在编译阶段被拒绝。'
    ],
    why: '每个 public 或 external 函数都是外部可触达入口，错误可见性等于主动暴露内部能力。状态可变性则帮助编译器守住资金和状态边界，两者共同决定合约是否保持预期行为。',
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
contract Visibility {
    uint256 public value;
    function _read() internal view returns (uint256) { return value; }
    function read() public view returns (uint256) { return _read(); }
    function write(uint256 next) external { value = next; }
    function add(uint256 a, uint256 b) public pure returns (uint256) { return a + b; }
    function deposit() public payable {}
}`,
    keyLines: [5, 6, 7, 8, 9],
    pitfalls: [
      { mistake: '把读取状态变量的函数标为 pure，或把修改状态的函数标为 view。', fix: 'pure 不读不写，view 只读；按函数实际状态访问选择修饰词。' },
      { mistake: '接收 ETH 的函数漏写 payable，或把私有函数误认为外部不可见。', fix: '收款入口加 payable，并按 internal/private/public/external 审核调用范围。' }
    ],
    reviewQuestion: {
      prompt: 'pure 与 view 的关键区别是什么？',
      answer: 'pure 不读不写状态，view 可读不可写。',
      explanation: '两者都禁止修改状态，区别仅在于是否允许读取链上状态。'
    },
    hints: {
      direction: '分别用“谁能调用”和“函数能怎样访问状态”两个维度检查声明。',
      key: '四种可见性、pure/view/payable、msg.value 与 calldata。'
    }
  },

  'ch3-kp3': {
    summary: '控制结构、new 与特殊变量组织执行',
    explanation: [
      'Solidity 支持 if、for、while 和 do-while，没有 foreach 或 loop 关键字。for 语句把初始化、条件和更新写在括号内；变量只在声明它的作用域内有效，离开代码块后不能继续访问。',
      'new 后跟合约类型和构造参数，可以在当前合约中部署一个新实例，并返回可调用其外部函数的合约引用。部署会消耗 Gas，新合约拥有独立地址和存储，不会自动继承调用合约的数据。',
      'msg.sender 表示当前这一层调用的直接发起者，tx.origin 表示整个交易的最初发起者，msg.value 表示附带 ETH。鉴权通常应使用 msg.sender，无上限循环则可能耗尽 Gas 并使交易回滚。'
    ],
    why: '循环边界和调用身份直接影响可用性与资金安全。无界循环会形成拒绝服务，混用 msg.sender 与 tx.origin 会造成钓鱼绕过；new 的部署成本和独立存储也常被初学者忽略。',
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
contract Child { uint256 public value; constructor(uint256 v) { value = v; } }
contract Factory {
    function create(uint256 v) public returns (Child) { return new Child(v); }
    function caller() public view returns (address) { return msg.sender; }
    function sum(uint256 n) public pure returns (uint256 total) {
        for (uint256 i = 0; i < n; i++) { total += i; }
    }
}`,
    keyLines: [5, 7, 8, 9],
    pitfalls: [
      { mistake: '用 tx.origin 代替 msg.sender 判断当前调用者身份。', fix: '鉴权使用直接调用者 msg.sender，避免中间恶意合约借用用户身份。' },
      { mistake: '让公开函数循环用户可控的超长数组或无限次数。', fix: '限制循环长度、分批处理或采用拉取模式，控制单次 Gas 成本。' }
    ],
    reviewQuestion: {
      prompt: '获取当前调用直接发起者应使用什么？',
      answer: 'msg.sender。',
      explanation: 'tx.origin 会穿透中间调用，不代表当前合约的直接调用者。'
    },
    hints: {
      direction: '从控制流、合约创建、作用域和全局调用信息四个方面逐项仔细核对。',
      key: 'for 三部分、new 部署实例、msg.sender 直接调用者、循环 Gas 上限。'
    }
  },

  'ch3-kp4': {
    summary: 'is 继承，virtual/override 覆盖',
    explanation: [
      'Solidity 使用 contract B is A 声明继承，子合约复用父合约的状态与函数。子合约可调用父合约的 public 和 internal 函数，但不能直接调用 private 函数，多重继承也是允许的。',
      '0.8.x 中，父函数允许覆盖必须标 virtual，子函数实际覆盖必须标 override，且可见性、参数和返回类型等签名规则要保持一致。若子函数还可能被下一层覆盖，也应标 virtual。',
      '抽象合约包含尚未实现的函数，不能直接部署，只能作为基类使用。构造函数负责部署时初始化；多重继承要显式处理基类构造参数，并理解线性化顺序，覆盖多个同名函数时需列出对应基类。'
    ],
    why: '继承能复用代码，也会把权限和状态逻辑扩散到多个合约。遗漏 virtual 或 override 会导致编译失败，错误覆盖还会改变实际执行的函数，使管理入口 bypass 或业务分支出错。',
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
contract A { function foo() public virtual returns (uint256) { return 1; } }
contract B is A { function foo() public virtual override returns (uint256) { return 2; } }
contract C is B { function foo() public override returns (uint256) { return 3; } }`,
    keyLines: [3, 4, 5],
    pitfalls: [
      { mistake: '只给子函数加 override，却忘记把父函数标为 virtual。', fix: '允许覆盖的父函数加 virtual，实际覆盖的子函数加 override。' },
      { mistake: '多重继承覆盖多个基类同名函数时只写一个 override。', fix: '按编译器要求列出全部被覆盖的基类，并检查继承顺序。' }
    ],
    reviewQuestion: {
      prompt: '父函数可覆盖、子函数执行覆盖分别要加什么？',
      answer: '父函数加 virtual，子函数加 override。',
      explanation: '0.8.x 要求覆盖关系在两端显式声明。'
    },
    hints: {
      direction: '先画继承关系，再逐层沿调用链核对父函数许可和子函数覆盖声明。',
      key: 'is 继承、virtual/override、抽象合约、多重继承线性化。'
    }
  },

  'ch3-kp5': {
    summary: '异常会回滚状态，应按用途选择失败方式',
    explanation: [
      'require 适合校验用户输入、余额和权限等外部条件，失败时回滚本次调用并退回未使用 Gas。revert 可直接结束执行，也可携带自定义错误；两者都适合可预期的业务失败。',
      'assert 用于检查代码内部不变量，例如计算后不应出现的关系。assert 失败会产生 Panic(0x01)，传统执行模型下会耗尽提供的 Gas，因此不应拿它替代普通输入校验。',
      '自定义错误通过 error 定义参数，比长字符串更节省 Gas 且便于解码。try/catch 只能捕获外部合约调用或 new 创建合约的失败，不能捕获当前合约的内部函数调用；内部失败应直接回滚。'
    ],
    why: '失败处理决定状态是否原子回滚、错误是否可解释以及 Gas 如何结算。用 assert 校验用户输入、自定义错误参数不匹配，或对内部调用使用 try/catch，都会降低可靠性并增加排障难度。',
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
contract Vault {
    error Insufficient(uint256 available, uint256 required);
    mapping(address => uint256) public balanceOf;
    function withdraw(uint256 amount) public {
        require(amount > 0, "zero");
        uint256 balance = balanceOf[msg.sender];
        if (amount > balance) revert Insufficient(balance, amount);
        balanceOf[msg.sender] = balance - amount;
    }
}`,
    keyLines: [5, 8, 9, 10, 11],
    pitfalls: [
      { mistake: '用 assert 检查普通用户输入，导致失败时 Gas 处理不理想。', fix: '外部条件使用 require 或 revert，assert 只检查内部不变量。' },
      { mistake: '对 internal 函数使用 try/catch，期望捕获其回滚。', fix: 'try/catch 用于外部调用或 new；内部调用失败直接向上回滚。' }
    ],
    reviewQuestion: {
      prompt: 'require 与 assert 最适合分别校验什么？',
      answer: 'require 校验外部条件，assert 校验内部不变量。',
      explanation: 'assert 失败属于内部逻辑错误，Gas 行为也不同。'
    },
    hints: {
      direction: '先判断失败来自用户输入还是程序不变量，再选择回滚与错误表达方式。',
      key: 'require/revert 回滚、assert/Panic、自定义 error、外部调用 try/catch。'
    }
  },

  'ch4-kp1': {
    summary: '交易用 nonce 排序并按实际 Gas 计费',
    explanation: [
      '外部账户由私钥控制，有 ETH 余额但没有合约代码；合约账户由代码控制，可以持有 ETH，却不能主动签名发起交易。两者共同构成以太坊账户模型，账户状态随区块执行更新。',
      '交易包含 nonce、接收方、value、data、Gas 限额和费用信息。nonce 从发送账户计数并随交易递增，节点用它拒绝重复或跳号交易，从而防止重放并保持同一账户的执行顺序。',
      'gasLimit 是发送者愿意提供的上限，gasUsed 是实际消耗量，费用由 gasUsed 与有效价格相乘决定。未使用的预付 Gas 退回；查询剩余 Gas 应使用 gasleft()，旧版 msg.gas 已移除。'
    ],
    why: 'nonce 错误会让交易长期 pending，费用理解错误会导致预算失真。把 gasLimit 当实际用量，或继续依赖已删除的 msg.gas，都会妨碍交易管理与合约资源控制，是链上开发常见事故。',
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
contract TxInfo {
    function fees(uint256 used, uint256 price) public pure returns (uint256) {
        return used * price;
    }
    function remainingGas() public view returns (uint256) {
        return gasleft();
    }
}`,
    keyLines: [6, 7, 9],
    pitfalls: [
      { mistake: '在 0.8.x 合约中读取 msg.gas 获取剩余燃料。', fix: '改用 gasleft()，msg.gas 已从语言中移除。' },
      { mistake: '把 gasLimit 与 gasUsed 都视为最终收费数量。', fix: 'gasLimit 是上限，实际费用按 gasUsed 与有效价格计算。' }
    ],
    reviewQuestion: {
      prompt: '防止同一账户交易重放的字段是什么？',
      answer: 'nonce。',
      explanation: 'nonce 严格递增，使节点能识别重复或顺序错误的交易。'
    },
    hints: {
      direction: '把交易字段与账户状态、费用结算、执行资源逐一对应并梳理关系。',
      key: 'EOA/合约账户、nonce 防重放、gasLimit 上限、gasUsed 实耗。'
    }
  },

  'ch4-kp2': {
    summary: '地址、收款地址与合约类型各有边界',
    explanation: [
      'address 是二十字节地址值，普通 address 只能保存地址和查询信息，不能直接发送 ETH。address payable 额外具备收款能力，可用 payable(address) 从普通地址显式转换，反向转换则是隐式的。',
      'address(this) 表示当前合约地址，address(this).balance 返回当前合约的 ETH 余额，单位是 wei。这个余额不等于某个 ERC20 代币余额，代币余额必须通过对应合约的 balanceOf 接口查询。',
      '合约名本身定义了一种类型，变量可保存该类型实例的地址并调用其外部函数。把地址写成 Token(address) 只是类型转换，并不会检查目标是否真的部署了符合接口的代码，调用仍可能失败。'
    ],
    why: 'ETH 与代币是不同资产，普通地址与收款地址也有不同能力。混用余额查询或漏做 payable 转换，轻则编译失败，重则把资金发往错误目标，是钱包和资产合约中的高频问题。',
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
contract Token { uint256 public totalSupply; }
contract Balances {
    Token public token;
    constructor() { token = new Token(); }
    function ethBalance() public view returns (uint256) { return address(this).balance; }
    function tip(address to) external { payable(to).transfer(1); }
}`,
    keyLines: [3, 7, 8],
    pitfalls: [
      { mistake: '假设 address 与 address payable 可以任意隐式互转。', fix: '转为收款地址需显式 payable(address)，反向转换才是隐式。' },
      { mistake: '用 address(this).balance 查询当前地址持有的代币数量。', fix: 'ETH 用 balance，代币通过代币合约的 balanceOf 接口查询。' }
    ],
    reviewQuestion: {
      prompt: 'address(this).balance 返回什么？',
      answer: '当前合约持有的 ETH 余额，单位为 wei。',
      explanation: '它读取地址的以太币余额，不读取任何代币余额。'
    },
    hints: {
      direction: '区分地址值、收款能力和合约实例三类信息，再检查资产查询对象。',
      key: 'address payable、payable 显式转换、address(this).balance、合约类型。'
    }
  },

  'ch4-kp3': {
    summary: '三种 ETH 转账的失败语义各不相同',
    explanation: [
      'transfer 失败会 revert，send 失败返回 false，call 返回 (bool, bytes) 并可指定 Gas。transfer 和 send 只附带有限 Gas，复杂收款合约可能因 Gas 不足而无法接收 ETH。',
      'receive() external payable 处理不带数据的纯 ETH 转账；fallback() external payable 处理有数据但无匹配函数，或缺少 receive 时的空数据转账。合约能否收款取决于这些入口。',
      'msg.sender 是直接调用者，msg.value 是本次调用附带的 wei 数额。call 会把执行权交给接收方，对方可在 receive 或 fallback 中回调；提款时应先更新余额再调用，并检查返回成功标志。'
    ],
    why: '忽略 send 或 call 的返回值会把失败付款记成成功；先转账后清零会打开重入窗口。固定 Gas 的转账方式也可能拒绝合法收款方，因此必须同时考虑兼容性、失败语义和重入风险。',
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
contract Bank {
    receive() external payable { require(msg.value > 0, "zero"); }
    fallback() external payable {}
    function byTransfer(address to) public { payable(to).transfer(1); }
    function bySend(address to) public returns (bool ok) { ok = payable(to).send(1); }
    function byCall(address to) public returns (bool ok, bytes memory data) {
        (ok, data) = payable(to).call{value: 1}(""); require(ok, "failed");
    }
}`,
    keyLines: [5, 6, 7, 8, 10],
    pitfalls: [
      { mistake: '调用 call 或 send 后不检查结果，继续记录成功状态。', fix: '检查布尔结果，失败时 revert；transfer 失败则会自动回滚。' },
      { mistake: '提款时先 call 转账再清零用户余额。', fix: '采用 CEI 先清零再交互，或为重入相关入口加锁并检查返回值。' }
    ],
    reviewQuestion: {
      prompt: 'send 转账失败时会自动 revert 吗？',
      answer: '不会，send 返回 false。',
      explanation: '必须自行检查返回值；transfer 失败才会自动回滚。'
    },
    hints: {
      direction: '比较三种方法的返回值、Gas 行为和外部回调，再检查接收入口。',
      key: 'transfer 自动回滚、send 返回 false、call 返回元组、receive/fallback。'
    }
  },

  'ch4-kp4': {
    summary: '选择器识别函数，ABI 编码承载参数',
    explanation: [
      '函数选择器是函数签名字符串做 keccak256 哈希后取前四字节，签名格式为函数名(参数类型)。类型之间不能有空格，参数名也不参与签名，例如 transfer(address,uint256) 才有标准选择器。',
      'abi.encode 按 ABI 规范编码参数，静态类型占三十二字节，动态类型还涉及偏移量和长度。abi.decode 按指定类型还原数据；abi.encodePacked 是紧凑编码，不适合直接替代标准 ABI 调用数据。',
      '底层调用通常把四字节选择器与 abi.encode 得到的参数拼接后放入 calldata。事件日志也遵循 ABI：indexed 参数进入 topics，非 indexed 参数进入 data，便于链下按地址和事件类型筛选。'
    ],
    why: '一个空格或错误的参数类型就会生成不同选择器，使调用落到不存在或错误的函数。动态类型编码错误还会让跨合约数据失真；在低层调用、签名和事件分析中，ABI 是共同语言。',
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
contract AbiDemo {
    function selector() public pure returns (bytes4) {
        return bytes4(keccak256("transfer(address,uint256)"));
    }
    function roundTrip() public pure returns (uint256, string memory) {
        bytes memory data = abi.encode(100, "hello");
        return abi.decode(data, (uint256, string));
    }
}`,
    keyLines: [5, 8, 9],
    pitfalls: [
      { mistake: '在函数签名字符串的类型之间加入空格或写入参数名。', fix: '严格使用 函数名(类型列表)，类型之间无空格、无参数名。' },
      { mistake: '把 abi.encodePacked 的结果直接当作标准 ABI 调用数据。', fix: '跨合约调用使用 abi.encode；紧凑编码仅用于明确约定的场景。' }
    ],
    reviewQuestion: {
      prompt: '函数选择器如何从函数签名得到？',
      answer: 'keccak256 哈希的前四个字节。',
      explanation: '先计算规范签名的 keccak256，再转换为 bytes4。'
    },
    hints: {
      direction: '把一次底层调用拆成选择器、参数编码和数据拼接三个步骤来分析。',
      key: '规范签名、keccak256 前四字节、abi.encode/decode、动态偏移。'
    }
  },

  'ch5-kp1': {
    summary: '外部调用先于状态更新会打开重入窗口',
    explanation: [
      '重入是外部合约在处理 ETH 或消息时再次调用当前合约。The DAO 事件的提款逻辑先向用户转账，再清零余额；收款合约在 receive 中重入时，旧余额仍可再次通过检查。',
      '攻击成立需要存在可回调的外部调用、尚未失效的状态检查，以及可重复获利的资金路径。每次重入都会形成新的调用帧，但只要共享余额未更新，就能重复读取同一笔名义存款。',
      '同一函数重入之外，还可能出现跨函数重入：另一函数共享同一状态，却仍按旧值放行。只修复一个 withdraw 不够，必须检查所有受外部调用影响、能够读写同一资金状态的入口。'
    ],
    why: '重入能把一次合法提款变成多次扣款，直接抽空合约资金。它依赖执行顺序而非复杂语法，仅修复表面入口可能留下跨函数路径，因此审计时要跟踪每次外部调用前后的共享状态。',
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
contract Vulnerable {
    mapping(address => uint256) public balances;
    function withdraw() public {
        uint256 amount = balances[msg.sender];
        (bool ok, ) = msg.sender.call{value: amount}("");
        require(ok, "failed");
        balances[msg.sender] = 0;
    }
}`,
    keyLines: [6, 7, 8, 9],
    pitfalls: [
      { mistake: '修复一个提款函数后，忽略共享余额的其他提款入口。', fix: '审查所有跨函数路径，统一 CEI 并对相关入口加同一重入锁。' },
      { mistake: '认为改用 transfer 就绝对消除了重入风险。', fix: 'transfer 仅限制 Gas；仍应更新状态并覆盖所有共享状态入口。' }
    ],
    reviewQuestion: {
      prompt: '哪种顺序最容易导致提款重入？',
      answer: '先对外转账，再更新用户余额。',
      explanation: '外部回调发生时，旧余额仍有效，可以再次进入提款逻辑。'
    },
    hints: {
      direction: '沿 ETH 流出方向寻找外部调用，并检查回调发生前哪些状态仍然有效。',
      key: 'receive/fallback 回调、交互先于生效、共享余额、跨函数路径。'
    }
  },

  'ch5-kp2': {
    summary: 'CEI 先改状态，重入锁阻止再次进入',
    explanation: [
      'CEI 是 Checks、Effects、Interactions：先校验权限和金额，再完成余额扣减等状态更新，最后执行外部调用。重入发生时看到的是新状态，原金额校验会失败，无法重复提取同一笔余额。',
      '重入锁用状态变量记录是否已进入。修饰符在函数体前要求未进入，再置为已进入；函数结束恢复未进入。这样即使状态更新顺序被其他逻辑破坏，重入调用也会立即失败。',
      'CEI 主要保证单个函数的顺序，不能自动覆盖共享状态的其他函数。对于多个提款、紧急出口或跨函数路径，应统一使用同一把锁；外部调用失败虽会回滚，锁和状态也应随交易一起恢复。'
    ],
    why: 'CEI 从资金顺序上消除窗口，重入锁提供额外防线，两者适合组合使用。只依赖 CEI 会漏掉跨函数重入，锁的放置或状态值错误则会让保护形同虚设，直接影响资金安全。',
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
contract Vault {
    uint256 public balance;
    bool private locked;
    modifier nonReentrant() { require(!locked, "locked"); locked = true; _; locked = false; }
    function withdraw() external nonReentrant {
        uint256 amount = balance; require(amount > 0, "empty");
        balance = 0;
        (bool ok, ) = msg.sender.call{value: amount}(""); require(ok, "failed");
    }
}`,
    keyLines: [6, 7, 9, 10, 11],
    pitfalls: [
      { mistake: '把重入锁的检查放在 _; 之后，函数体已执行才阻止重入。', fix: '在 _; 前检查并置为已进入，在 _; 后恢复未进入。' },
      { mistake: '多个共享资金的函数中只有一个使用重入锁。', fix: '给全部相关入口使用同一锁，或严格统一 CEI 并证明无跨函数路径。' }
    ],
    reviewQuestion: {
      prompt: 'CEI 的正确顺序是什么？',
      answer: '检查 → 生效 → 交互。',
      explanation: '先校验，再更新状态，最后才进行外部调用。'
    },
    hints: {
      direction: '先把函数拆成检查、状态修改和外部调用，再评估所有共享状态入口。',
      key: 'Checks/Effects/Interactions、进入状态、跨函数重入、统一重入锁。'
    }
  },

  'ch5-kp3': {
    summary: '鉴权、随机数和批量付款各有信任风险',
    explanation: [
      'tx.origin 始终是整个交易的最初发起人，中间恶意合约调用时它仍可能是 owner，因此用它鉴权会被钓鱼绕过。msg.sender 只表示直接调用者，更适合权限判断，但仍需确认调用者身份。',
      'block.timestamp 可被验证者小幅调整，block.prevrandao 也不适合直接当作公平随机源。把二者哈希后抽奖仍可能被预测或影响，关键随机场景应使用可验证随机服务或适当的提交揭示方案。',
      '循环向大量地址逐个转账时，任一接收方失败就 revert 整笔交易，恶意用户可以拒绝收款来阻塞所有人。pull 模式让用户自行领取，可把单个接收失败限制在各自交易中。'
    ],
    why: '这些漏洞分别破坏身份、公平性和可用性，且常与业务逻辑纠缠。timestamp 并非完全不可控，tx.origin 并非合约调用者，批量 push 也会放大单点故障，不能凭经验默认安全。',
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
contract AuthCheck {
    address public owner;
    constructor() { owner = msg.sender; }
    function authorized() public view returns (bool) { return msg.sender == owner; }
    function isOrigin() public view returns (bool) { return tx.origin == owner; }
}`,
    keyLines: [5, 7, 8],
    pitfalls: [
      { mistake: '用 tx.origin 鉴权，或把区块时间戳当作不可操纵的随机源。', fix: '鉴权用 msg.sender；随机性采用可验证随机源或谨慎的提交揭示。' },
      { mistake: '在循环中向不可信地址 push 转账，一次失败拖垮全部操作。', fix: '改用 pull 模式，让每位接收者单独领取并自行承担失败。' }
    ],
    reviewQuestion: {
      prompt: '为什么 tx.origin 不适合用于合约鉴权？',
      answer: '它表示交易最初发起人，不表示直接调用者。',
      explanation: '恶意中间合约可借用用户发起的交易绕过检查。'
    },
    hints: {
      direction: '分别追踪身份来源、随机数可预测性和批量操作的各类单点失败问题。',
      key: 'msg.sender/tx.origin、可验证随机性、pull 模式、时间戳可调。'
    }
  },

  'ch5-kp4': {
    summary: '审计需要人工分析、工具辅助和修复复测',
    explanation: [
      '审计先梳理需求、资产流向、角色权限和部署方式，再建立威胁模型。随后逐函数人工审查状态变化与外部调用，自动化工具用于补充常见模式，而不是代替对业务逻辑的理解。',
      '发现提款先转账后清零这类问题时，要记录可触发的调用路径、资金影响和严重等级。报告应给出可验证的根因与修复建议，避免只贴工具输出或泛泛要求“注意安全”。',
      '修复后必须重新审计并做回归复测，确认原漏洞关闭且没有引入新问题。工具未报告不代表没有风险，高危未关闭也不应直接部署主网，审计只能降低风险而非承诺绝对安全。'
    ],
    why: '自动化扫描难以理解业务前提和经济激励，人工审查也可能遗漏机械模式，两者需要互补。跳过复测会让错误修复重新进入生产，而“无高危”也常被误读为绝对安全。',
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
contract AuditTarget {
    mapping(address => uint256) public balances;
    function withdraw() public {
        uint256 amount = balances[msg.sender];
        (bool ok, ) = msg.sender.call{value: amount}("");
        require(ok, "failed");
        balances[msg.sender] = 0;
    }
}`,
    keyLines: [6, 7, 8, 9],
    pitfalls: [
      { mistake: '把一次工具扫描无高危等同于合约一定安全。', fix: '结合业务建模、人工审查和工具结果，持续评估未覆盖风险。' },
      { mistake: '修复后只重扫一次，不验证原攻击路径和回归行为。', fix: '复现原问题、验证修复、做回归测试并记录关闭证据。' }
    ],
    reviewQuestion: {
      prompt: '审计发现高危后，上线前还缺哪一步？',
      answer: '修复并重新审计复测，确认问题关闭。',
      explanation: '只有验证修复有效且未引入回归，才能进入发布决策。'
    },
    hints: {
      direction: '按理解业务、识别威胁、审查扫描、修复复测和报告定级的完整排序进行。',
      key: '资金流向、可达路径、严重等级、人工与工具互补、完整关闭证据链。'
    }
  },

  'ch6-kp1': {
    summary: '修饰符在 _; 处插入函数体执行',
    explanation: [
      'modifier 定义可复用的前置或后置逻辑，_; 表示被修饰函数体的插入位置。onlyOwner 通常先 require(msg.sender == owner)，再写 _;，确保检查通过后才执行状态修改或资金操作。',
      '修饰符可以没有 _;，此时被修饰函数体不会运行；也可以把逻辑放在 _; 前后。鉴权若放在 _; 后，函数已经执行完毕才检查，虽然失败会回滚，但会产生错误语义和不必要的外部交互。',
      '一个函数可附加多个修饰符，按声明顺序从左到右嵌套执行前置检查。顺序影响先暴露哪个错误和 Gas 消耗，应把成本低且常见失败的检查放前面，并逐个敏感入口核对是否真的附加。'
    ],
    why: '修饰符能集中权限逻辑，但“已定义”不等于“已使用”。遗漏附加、占位符位置错误或多修饰符顺序混乱，都会让管理函数公开或产生意外行为，是权限审计的重点。',
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
contract Owned {
    address public owner;
    constructor() { owner = msg.sender; }
    modifier onlyOwner() { require(msg.sender == owner, "not owner"); _; }
    function setOwner(address next) public onlyOwner { owner = next; }
    function adminCall() public onlyOwner returns (uint256) { return 1; }
}`,
    keyLines: [6, 7, 8, 9],
    pitfalls: [
      { mistake: '在 onlyOwner 中先写 _; 再执行权限检查。', fix: '把 require 放在 _; 前，让函数体只在鉴权通过后执行。' },
      { mistake: '定义了权限修饰符，却忘记加到 setOwner 等敏感函数。', fix: '逐个检查外部入口的修饰符，定义与使用必须同时存在。' }
    ],
    reviewQuestion: {
      prompt: '修饰符中的 _; 表示什么？',
      answer: '在此处执行被修饰的函数体。',
      explanation: '没有 _; 时函数体不会执行，其位置决定前后逻辑。'
    },
    hints: {
      direction: '观察 require 与 _; 的先后，再检查每个敏感函数是否实际引用修饰符。',
      key: '前置检查、_; 占位符位置、后置处理、多个修饰符从左到右执行。'
    }
  },

  'ch6-kp2': {
    summary: '单所有者与多角色是两种权限模型',
    explanation: [
      'OpenZeppelin Ownable 用 owner 记录所有者，onlyOwner 限制管理函数，transferOwnership 把所有权转给新地址并发出事件。所有权高度集中，适合简单管理，但丢失私钥可能让管理功能永久不可用。',
      'AccessControl 用 bytes32 标识角色，grantRole 授予、revokeRole 撤销、hasRole 查询。DEFAULT_ADMIN_ROLE 默认管理角色，setRoleAdmin 可改变角色的管理员。',
      'Ownable 与 AccessControl 可以结合，但必须明确哪个权限负责哪些操作。示例接口只声明标准方法，不引入第三方依赖；实际项目应采用经过审计的固定版本实现，并核对构造函数初始化。'
    ],
    why: '成熟权限库减少重复实现错误，但错误配置仍会扩大权限。把 DEFAULT_ADMIN_ROLE 交给过多地址、混淆 owner 与业务角色，或遗漏所有权事件监控，都会让失陷影响面失控。',
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
interface IOwnable {
    function owner() external view returns (address);
    function transferOwnership(address next) external;
}
interface IAccessControl {
    function grantRole(bytes32 role, address account) external;
    function revokeRole(bytes32 role, address account) external;
    function setRoleAdmin(bytes32 role, bytes32 adminRole) external;
}`,
    keyLines: [2, 3, 4, 6, 7, 8, 9],
    pitfalls: [
      { mistake: '把 onlyRole 当成 Ownable 的所有者限制修饰符。', fix: 'Ownable 使用 onlyOwner；角色权限使用 AccessControl 的 onlyRole。' },
      { mistake: '随意授予 DEFAULT_ADMIN_ROLE，忽视其可管理其他角色。', fix: '严格限制默认管理员，并明确角色管理员与业务角色的职责。' }
    ],
    reviewQuestion: {
      prompt: 'AccessControl 中授予角色应调用什么方法？',
      answer: 'grantRole(role, account)。',
      explanation: '撤销使用 revokeRole，查询使用 hasRole。'
    },
    hints: {
      direction: '比较单一 owner 与多角色权限两种模型，再关注角色由谁授予和撤销。',
      key: 'onlyOwner、grantRole/revokeRole、DEFAULT_ADMIN_ROLE。'
    }
  },

  'ch6-kp3': {
    summary: '最小权限要求按职责拆分并限制能力',
    explanation: [
      '最小权限原则要求每个角色只拥有完成职责所必需的能力。铸币、暂停和升级的影响不同，应分别授权并设置调用范围，避免一个管理员地址同时控制全部关键操作。',
      '角色分离降低单点失陷的爆炸半径，但多签只是执行方式，不自动等于职责分离。如果同一个多签仍独揽铸币、暂停和升级，关键能力依旧集中，需要进一步拆分角色和审批流程。',
      'Defender 等管理工具可辅助多签提案、权限操作和自动化执行，但不能替代链上权限设计。代码中的 onlyRole 检查、角色管理员配置和链下签名策略必须一致，并保留操作审计记录。'
    ],
    why: '多余权限会把一次普通误操作或私钥泄露升级为全面失控。拆分角色、限制管理入口并记录执行过程，可以缩小影响范围，也让审计更容易判断每项操作是否真的必要。',
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
contract Roles {
    mapping(bytes32 => mapping(address => bool)) public hasRole;
    function mint() external {
        require(hasRole[keccak256("MINTER_ROLE")][msg.sender], "denied");
    }
    function upgrade() external {
        require(hasRole[keccak256("UPGRADER_ROLE")][msg.sender], "denied");
    }
}`,
    keyLines: [5, 6, 7],
    pitfalls: [
      { mistake: '把铸币、暂停和升级全部交给同一个 owner 或多签。', fix: '按职责拆分角色和审批流程，多签不能替代最小权限设计。' },
      { mistake: '认为角色越多越复杂就越安全，忽略实际使用边界。', fix: '从业务动作出发精简角色，只授予必要能力并定期复核。' }
    ],
    reviewQuestion: {
      prompt: '哪种设计更符合角色分离？',
      answer: '铸币、暂停和升级由不同角色负责。',
      explanation: '分离关键职责可以降低单点失陷的影响。'
    },
    hints: {
      direction: '列出关键动作，再判断每个动作需要哪些角色以及是否可由一个主体兼任。',
      key: '最小权限、职责分离、角色管理员、多签不等于权限拆分设计边界。'
    }
  },

  'ch6-kp4': {
    summary: '权限漏洞来自错误身份、漏检和未初始化',
    explanation: [
      'tx.origin 是最初交易发起人，owner 被诱导调用恶意合约后，恶意合约再调用目标函数仍会看到 owner，导致鉴权绕过。权限检查应基于当前直接调用者 msg.sender，并考虑代理调用场景。',
      '敏感函数漏加 onlyOwner 或 onlyRole，任何人都能修改价格、增发代币或升级实现。修饰符已经定义并不代表自动生效，必须逐个检查外部入口，尤其是所有权和紧急函数。',
      '代理实现通常不用构造函数初始化代理存储。如果 initialize 未调用，owner 可能仍为零地址，攻击者可抢先初始化。部署与初始化应在原子流程中完成，并用一次性标志阻止重复调用。'
    ],
    why: '权限漏洞往往直接导致资金被盗或合约被接管，且利用成本很低。一次漏修饰符、一个错误身份变量或一段未初始化的部署窗口，就足以让所有防护失效。',
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
contract UnsafeWallet {
    address public owner;
    function initialize(address next) public { owner = next; }
    function setOwner(address next) public { owner = next; }
}`,
    keyLines: [5, 6],
    pitfalls: [
      { mistake: '用 tx.origin 判断 owner，或让 initialize 缺少未初始化状态校验。', fix: '身份用 msg.sender；初始化需校验未执行、参数有效并防止抢跑。' },
      { mistake: '代理部署后忘记初始化，或允许 initialize 被再次调用。', fix: '原子部署并初始化，使用 initialized 标志锁定初始化入口。' }
    ],
    reviewQuestion: {
      prompt: '代理部署后忘记 initialize 的主要风险是什么？',
      answer: 'owner 仍可能是零地址，攻击者可抢先初始化。',
      explanation: '构造函数不会替代理存储完成初始化，必须显式执行一次初始化。'
    },
    hints: {
      direction: '列出所有能改变所有权、资金和实现地址的入口，逐一核对调用者与初始化状态。',
      key: 'msg.sender 身份、敏感入口修饰符、初始化抢跑、原子部署。'
    }
  },

  'ch7-kp1': {
    summary: '整数范围由位宽决定，窄化转换会截断',
    explanation: [
      'Solidity 的 int 与 uint 以八位为步长提供多种位宽。uintN 范围是 0 到 2^N−1，intN 范围是 −2^(N−1) 到 2^(N−1)−1，因此 uint8 最大 255，int8 最小 −128。',
      'uint256 与 int256 适合一般计数和金额，较小位宽可节省存储但增加越界风险。选择类型时要按业务最大值判断，不能只因当前数值较小就忽略未来增长和单位换算。',
      '显式转换不等于安全转换。uint8(300) 会截取低位得到 44，0.8.x 的默认溢出检查不会阻止这种窄化转换。接收用户输入时，应先验证不超过目标类型最大值，再执行转换。'
    ],
    why: '金额单位、年龄和计数经常需要窄化表示，未经检查的转换会把大值悄悄变成另一个合法小值。默认算术检查不能发现显式截断，因此边界校验必须发生在转换之前。',
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
contract Integers {
    function ranges() public pure returns (uint8, int8, uint256) {
        return (255, -128, type(uint256).max);
    }
    function toSmall(uint256 x) public pure returns (uint8) {
        require(x <= type(uint8).max, "too large");
        return uint8(x);
    }
}`,
    keyLines: [5, 8],
    pitfalls: [
      { mistake: '认为 0.8.x 会自动阻止 uint8(x) 的窄化截断。', fix: '转换前显式检查 x <= type(uint8).max，再执行类型转换。' },
      { mistake: '把无符号整数范围算成 0 到 2^N，包含最大值本身。', fix: '最大值是 2^N−1，例如 uint8 最大值为 255。' }
    ],
    reviewQuestion: {
      prompt: 'uint8 的最大值是多少？',
      answer: '255。',
      explanation: '八位无符号整数共有 256 个取值，从 0 到 255。'
    },
    hints: {
      direction: '先根据位宽用数学公式计算边界，再清楚区分算术越界与显式窄化转换。',
      key: 'uintN/intN 范围、type(uintN).max、转换前检查、低位截断。'
    }
  },

  'ch7-kp2': {
    summary: '0.8.x 默认防溢出，unchecked 可回绕',
    explanation: [
      '在 Solidity 0.8.x 中，checked 算术运算遇到上溢或下溢会抛出 Panic(0x11)，本次调用及其状态变化全部回滚。例如 uint8 的 255 加 1 不会得到 256，更不会静默继续。',
      'unchecked 块关闭其中的溢出与下溢检查，运算按类型位宽回绕，uint8 的 255 加 1 得到 0。它适合循环递增、已由前置条件保证的差值计算等可证明安全的场景。',
      'Panic 还区分其他错误：assert 失败通常为 0x01，除零为 0x12，数组越界为 0x32。排查回滚数据时要结合错误码和代码位置，不能把所有 Panic 都当成整数溢出。'
    ],
    why: '溢出会破坏供应量、余额和时间计算， unchecked 又让错误静默发生。理解默认检查与回绕边界，才能有选择地优化 Gas，同时避免把资金运算置于无保护状态。',
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
contract Arithmetic {
    function checked(uint8 x) public pure returns (uint8) { return x + 1; }
    function wrapped(uint8 x) public pure returns (uint8) {
        unchecked { return x + 1; }
    }
}`,
    keyLines: [5, 7],
    pitfalls: [
      { mistake: '用 unchecked 包住由用户直接控制的金额累加或扣减。', fix: '保留默认检查，或先证明边界并用 require 约束输入。' },
      { mistake: '把 Panic(0x11) 与除零、断言失败或数组越界混淆。', fix: '按错误码定位：0x11 溢出、0x12 除零、0x01 断言、0x32 越界。' }
    ],
    reviewQuestion: {
      prompt: 'unchecked 中 uint8 的 255 + 1 等于多少？',
      answer: '0。',
      explanation: '关闭检查后按八位宽度回绕，256 的最低位模式为 0。'
    },
    hints: {
      direction: '检查算术是否位于 unchecked 内，再根据类型位宽判断回绕结果。',
      key: '默认 checked、Panic(0x11)、模 2^N 回绕、安全边界证明。'
    }
  },

  'ch7-kp3': {
    summary: '代理用delegatecall在自身存储执行逻辑',
    explanation: [
      '已部署合约的代码默认不可直接修改，代理模式保留稳定的代理地址和存储，通过升级逻辑合约来修复漏洞或增加功能。用户仍调用代理，不必迁移资产和地址。',
      'delegatecall 借用目标合约的代码，但存储读写发生在调用者代理中，msg.sender 与 msg.value 也保持不变。普通 call 则使用目标合约自己的存储上下文，两者不能混淆。',
      '升级入口必须严格授权，目标实现也要经过验证。若任何人都能改 implementation，就能让恶意代码在代理上下文中改写全部存储和资金；fallback 还应检查 delegatecall 的返回结果。'
    ],
    why: '代理让不可变代码获得修复能力，也把实现地址变成最高权限目标。缺少升级保护会把这种能力直接交给攻击者，一次恶意升级就可能控制代理中的全部资产。',
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
contract Proxy {
    address public implementation; address public immutable admin;
    constructor(address impl) { implementation = impl; admin = msg.sender; }
    function upgrade(address next) external { require(msg.sender == admin, "not admin"); implementation = next; }
    fallback() external payable {
        (bool ok, ) = implementation.delegatecall(msg.data);
        require(ok, "failed");
    }
}`,
    keyLines: [4, 5, 6, 8, 9],
    pitfalls: [
      { mistake: '升级函数没有权限控制，任何人都能替换实现地址。', fix: '限制为受控管理员或多签，并记录和验证每次实现升级。' },
      { mistake: '把 delegatecall 理解为在逻辑合约自己的存储上执行。', fix: 'delegatecall 使用代理调用者的存储上下文，状态布局必须兼容。' }
    ],
    reviewQuestion: {
      prompt: 'delegatecall 执行逻辑时使用谁的存储？',
      answer: '调用者代理的存储。',
      explanation: '它借用目标代码，但保留调用者的存储与调用上下文。'
    },
    hints: {
      direction: '分别追踪代码来源、存储位置和调用身份，再检查谁能修改实现地址。',
      key: '稳定代理地址、delegatecall 存储上下文、升级授权、返回值检查。'
    }
  },

  'ch7-kp4': {
    summary: '升级保持存储布局，initializer 初始化',
    explanation: [
      '透明代理把升级管理放在代理合约，由管理员调用升级；UUPS 把升级函数放在逻辑合约，代理主要负责转发。两者都能升级，但权限入口和实现版本要求不同。',
      '逻辑合约升级时，原有状态变量必须保持顺序和类型，新变量只能向后追加，必要时使用存储间隙。若在旧变量前插入字段，后续变量会读取错误 slot，导致 owner 或余额被错位解释。',
      '构造函数只在逻辑合约自身部署时执行，不会初始化代理的存储。应使用 initializer 修饰的一次性初始化函数，并在部署流程中原子执行；同时防止重复初始化和无人初始化。'
    ],
    why: '存储布局冲突会静默破坏已有资产和权限，构造函数误区会让代理处于未初始化状态。升级不仅涉及代码替换，还涉及状态兼容、初始化原子性和升级入口保护。',
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
contract V2 {
    address public owner; uint256 public totalSupply;
    uint256 public newFeature;
    bool private initialized;
    function initialize(address next) public {
        require(!initialized && next != address(0), "invalid");
        owner = next; initialized = true;
    }
}`,
    keyLines: [5, 6, 7, 9, 10],
    pitfalls: [
      { mistake: '升级时在原有状态变量之前插入新字段，造成存储错位。', fix: '保持旧变量顺序和类型，只在末尾追加并预留 storage gap。' },
      { mistake: '依赖构造函数初始化代理存储，或允许初始化重复执行。', fix: '改用带一次性保护的 initializer，并在部署时原子初始化。' }
    ],
    reviewQuestion: {
      prompt: '代理中的状态应使用构造函数还是 initializer 初始化？',
      answer: '使用一次性 initializer。',
      explanation: '构造函数不会在代理存储上下文中自动执行。'
    },
    hints: {
      direction: '对比新旧状态变量的声明顺序，再检查初始化代码在哪个存储上下文运行。',
      key: '透明代理/UUPS、存储追加与 gap、initializer、原子部署。'
    }
  },

  'ch8-kp1': {
    summary: '综合审计要把代码模式与可利用路径结合',
    explanation: [
      '已知漏洞不是孤立清单，而要结合业务判断可达性。看到外部 call 后更新余额，应追踪收款方回调；看到 unchecked 金额累加，要判断输入是否可能触及上限，而不是仅凭关键字下结论。',
      '弱随机数、tx.origin 鉴权、缺失权限和开放铸币分别威胁公平性、身份与资产控制。timestamp 与区块哈希可被预测或小幅影响，不应直接承担关键抽奖等不可预测性要求。',
      '一份合约可能同时存在多类问题。修复重入后还要检查管理员入口，修复算术后还要检查跨函数路径；应以状态、资金和权限为线索建立完整调用图，避免漏项。'
    ],
    why: '最终审计面对的是组合风险，单点修复很容易留下第二条利用路径。把代码特征与触发条件、资金影响和修复完整性结合，才能从“找到一行问题”提升为“确认系统可利用面”。',
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
contract Unsafe {
    uint256 public seed = block.timestamp; mapping(address => uint256) public balances;
    function draw() public view returns (address) { return address(uint160(uint256(keccak256(abi.encodePacked(seed, msg.sender))))); }
    function withdraw() public {
        uint256 amount = balances[msg.sender];
        (bool ok, ) = msg.sender.call{value: amount}(""); require(ok, "failed");
        balances[msg.sender] = 0;
    }
}`,
    keyLines: [4, 5, 7, 8, 9],
    pitfalls: [
      { mistake: '只凭 block.timestamp 或 call 等关键字直接定性，不检查可利用路径。', fix: '追踪调用者、状态前提和资金影响，确认漏洞确实可达。' },
      { mistake: '修完重入就结束审计，忽略同一合约中的权限和随机数问题。', fix: '按资金、权限、随机性和状态不变量分类复核全部入口。' }
    ],
    reviewQuestion: {
      prompt: '为什么 block.timestamp 不能作为强随机数种子？',
      answer: '它可被出块者小幅调整，也可能被预测。',
      explanation: '哈希不会自动增加不可预测性，关键随机性需要可信随机源。'
    },
    hints: {
      direction: '先画资金与权限流，再按重入、算术、随机数和访问控制逐类核对。',
      key: '外部调用回调、unchecked、可操纵随机源、敏感入口授权。'
    }
  },

  'ch8-kp2': {
    summary: '规范审计先建模，后扫描复测并定级',
    explanation: [
      '审计流程从需求与文档梳理开始，明确资产、用户、管理员和信任假设，再进行威胁建模。资金流向不清楚时直接读代码，很容易把设计意图误判为实现意图。',
      '人工代码审查是核心，自动化工具用于补充常见漏洞模式。发现问题后要验证触发条件和影响范围，完成修复再复测，最后按严重、高危、中危、低危和建议等等级出具报告。',
      '严重问题通常意味着可直接造成重大资金损失、合约全面失控或不可逆破坏。报告应说明根因、位置、攻击场景和修复建议，同时披露审计范围、假设与无法覆盖的风险。'
    ],
    why: '流程化审计减少个人经验和工具偏好造成的遗漏，复测保证问题真正关闭。合理定级帮助团队安排修复优先级，明确范围与假设则避免把审计报告误当成绝对安全保证。',
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
contract AuditSample {
    address public owner;
    uint256 public total;
    constructor() { owner = msg.sender; }
    function add(uint256 x) external {
        require(msg.sender == owner, "not owner");
        unchecked { total += x; }
    }
}`,
    keyLines: [5, 6, 8],
    pitfalls: [
      { mistake: '跳过业务和资金流梳理，直接运行工具并据输出下结论。', fix: '先理解需求和威胁模型，再人工审查、工具扫描和复测。' },
      { mistake: '报告只列问题，不写范围、假设、利用条件和修复验证。', fix: '记录证据与影响，修复后复测，并明确审计边界。' }
    ],
    reviewQuestion: {
      prompt: '审计报告的最高危害等级通常是什么？',
      answer: '严重（Critical）。',
      explanation: '它表示可能直接导致重大资金损失或合约全面失控。'
    },
    hints: {
      direction: '按需求梳理、威胁建模、人工审查、工具扫描、复测和报告六步排序。',
      key: '资产与信任假设、可达性、修复复测、严重等级、审计范围与证据。'
    }
  },

  'ch8-kp3': {
    summary: 'Slither 静态查，Mythril 符号执行',
    explanation: [
      'Slither 是静态分析工具，直接分析 Solidity 源码或抽象语法树，不需要实际运行交易即可发现常见模式，例如重入、未检查低层调用返回值和危险权限。它的结果需要结合代码上下文复核。',
      'Mythril 主要使用符号执行，把输入视为符号并探索可能执行路径，再通过 SMT 求解器判断约束能否满足。它适合发现特定路径上的危险状态，但复杂合约可能出现路径爆炸和覆盖不足。',
      '工具报告中的 detector、位置和严重等级只是线索。要判断是否误报，需要检查调用者、前置条件和业务假设；工具未报警也不证明安全，不能用简单抑制规则替代修复。'
    ],
    why: '静态分析与符号执行能快速扩大审计覆盖面，却不能理解全部业务语义。正确解读报告、验证可利用性并保留人工复核，才能把工具输出转化为可靠结论，避免漏报和误报。',
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
contract ToolFinding {
    receive() external payable {}
    function pay(address to, uint256 amount) public {
        (bool ok, ) = to.call{value: amount}("");
        // 未检查 ok，Slither 会报 unchecked-low-level-call。
    }
}`,
    keyLines: [6, 7],
    pitfalls: [
      { mistake: '把工具没有报告高危误认为合约没有漏洞风险。', fix: '结合人工业务审查、测试和其他工具，工具只覆盖部分模式。' },
      { mistake: '看到 unchecked-low-level-call 后只抑制警告，不检查失败语义。', fix: '验证 ok 并在失败时回滚，同时复核对应业务状态是否正确。' }
    ],
    reviewQuestion: {
      prompt: 'Mythril 主要使用哪种分析技术？',
      answer: '符号执行。',
      explanation: '它探索符号执行路径，并用求解器判断约束是否可满足。'
    },
    hints: {
      direction: '从工具是否执行真实交易、分析源码还是路径约束来区分技术路线。',
      key: 'Slither/AST 静态模式、Mythril 符号执行、SMT 求解、误报复核。'
    }
  },

  'ch8-kp4': {
    summary: 'ERC20 管授权，ERC721 安全转账查接收方',
    explanation: [
      'ERC20 定义余额、总量、转账和授权接口。transferFrom 必须检查 from 到 msg.sender 的 allowance 并扣减额度；余额不足时按本题规范应 revert，不能只返回 false。',
      'ERC721 的 NFT 具有唯一 tokenId，transferFrom 依赖所有权或授权。转给合约地址时，safeTransferFrom 会调用接收方的 onERC721Received，确认对方能够接收和处理这类 NFT。',
      '普通 transferFrom 不检查接收合约是否支持 NFT，可能把资产锁在无法转出的地址。allowance 未检查则允许任何人转移他人代币，是 ERC20 风格实现中最严重的授权缺陷之一。'
    ],
    why: '代币接口兼容不代表实现安全。遗漏授权检查会直接盗走余额，忽略 NFT 接收回调会让资产永久锁死；审计 ERC 标准时既要检查接口行为，也要检查授权与接收方约束。',
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
interface IERC20Like {
    function transfer(address to, uint256 amount) external returns (bool);
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
    function allowance(address owner, address spender) external view returns (uint256);
}
interface IERC721Receiver {
    function onERC721Received(address operator, address from, uint256 tokenId, bytes calldata data) external returns (bytes4);
}`,
    keyLines: [2, 3, 4, 5, 7, 8],
    pitfalls: [
      { mistake: 'transferFrom 直接扣减他人余额，不检查或扣减 allowance。', fix: '先验证授权额度，再扣减 allowance 和 from 余额并增加 to 余额。' },
      { mistake: '把 NFT 转给不支持的合约时使用普通 transferFrom。', fix: '使用 safeTransferFrom，让接收合约通过回调确认支持 NFT。' }
    ],
    reviewQuestion: {
      prompt: '把 NFT 转给合约地址优先使用哪个方法？',
      answer: 'safeTransferFrom。',
      explanation: '它会检查接收方是否实现 onERC721Received，避免 NFT 被锁死。'
    },
    hints: {
      direction: 'ERC20 看谁有权转他人资产，ERC721 看接收方能否处理转入的 NFT。',
      key: 'allowance 授权扣减、safeTransferFrom、onERC721Received 回调。'
    }
  },

  'ch8-kp5': {
    summary: '综合实战要找出资金与控制流的全部漏洞',
    explanation: [
      '综合审计先列出资产入口和出口，再检查每个控制参数谁能修改。以 Shop 为例，buy 收款记积分，refund 按积分乘价格退款，setPrice 又能改价格，因此退款额和销售规则都受同一状态影响。',
      'refund 先 call 转账后清零积分，收款合约可在回调中再次退款，形成重入；setPrice 没有权限限制，任何人可把价格改为零或操纵退款计算，形成管理权限缺失。',
      '修复必须覆盖两类根因：refund 采用先清零再转账或加重入锁，setPrice 增加最小权限并约束价格范围。随后构造攻击回归用例，确认原路径失败且正常购买、退款仍正确。'
    ],
    why: '完整小合约中的漏洞常跨函数组合，只修一处会留下另一条损失路径。按资金流和控制流系统排查，可以在最终审计中避免被表面业务迷惑，也能验证修复没有破坏正常流程。',
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
contract Shop {
    mapping(address => uint256) public credits; uint256 public price = 1 ether;
    function buy() public payable { require(msg.value >= price, "low"); credits[msg.sender] += 1; }
    function refund() public {
        uint256 amount = credits[msg.sender] * price;
        (bool ok, ) = msg.sender.call{value: amount}(""); require(ok, "failed"); credits[msg.sender] = 0;
    }
    function setPrice(uint256 p) public { price = p; }
}`,
    keyLines: [4, 5, 6, 8, 9, 11],
    pitfalls: [
      { mistake: '找到重入后就停止，忽略无权限的价格修改函数。', fix: '继续追踪所有影响资金计算的状态变量及其外部写入口。' },
      { mistake: '只把转账顺序调换，却不验证重入锁和权限修复。', fix: '按根因修复资金顺序与控制权限，并用攻击和正常流程回归。' }
    ],
    reviewQuestion: {
      prompt: 'Shop 中 refund 与 setPrice 分别暴露哪类问题？',
      answer: 'refund 有重入风险，setPrice 缺少权限控制。',
      explanation: '前者利用回调重复退款，后者允许任何人操纵价格。'
    },
    hints: {
      direction: '分别追踪 ETH 流入流出、积分变化和价格写入权限，寻找组合利用路径。',
      key: 'CEI、外部回调、最小权限、价格操纵、修复后的回归验证流程。'
    }
  }
};

export const chapterLessons = {
  1: {
    concept: "智能合约是部署在区块链上的程序：当预设条件被满足时，它会按照代码自动执行。Solidity 源码先经过编译器变成字节码，再由以太坊虚拟机运行。",
    analogy: "把它想成一台自动售货机。你投入符合要求的金额并按下按钮，它不需要店员判断，就会按固定规则出货；规则一旦设定，任何人都能检查。",
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract HelloWeb3 {
    string public greeting = "Hello, Web3!";
    uint256 public version = 1;

    event GreetingChanged(address indexed caller, string message);

    constructor(string memory initialGreeting) {
        greeting = initialGreeting;
    }

    function setGreeting(string calldata newGreeting) external {
        greeting = newGreeting;
        emit GreetingChanged(msg.sender, newGreeting);
    }

    function sayHello() external view returns (string memory) {
        return greeting;
    }
}`,
    keyLines: [4, 6, 10, 12, 16],
    objectives: ["读懂合约的基本结构", "理解状态变量与函数", "认识版本声明与 SPDX", "了解 Remix 部署流程"]
  },
  2: {
    concept: "状态变量保存在合约的持久化存储中。不同类型决定数据怎样被解释，storage、memory 和 calldata 则决定引用类型数据存放在哪里，以及能否被修改。",
    analogy: "状态变量像店铺后仓的库存，函数是店员的操作流程。库存不会因为一次查询而消失，但员工手里的临时清单用完后就可以丢弃。",
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract StorageLab {
    struct Player {
        string name;
        uint256 score;
    }

    mapping(address => Player) public players;
    uint256 public totalPlayers;

    function register(string calldata name) external {
        players[msg.sender] = Player(name, 0);
        totalPlayers++;
    }

    function addScore(uint256 amount) external {
        Player storage player = players[msg.sender];
        player.score += amount;
    }
}`,
    keyLines: [6, 7, 12, 13, 16, 20],
    objectives: ["区分值类型与引用类型", "理解 mapping 和 struct", "辨认 storage 与 calldata", "知道常见类型的默认值"]
  },
  3: {
    concept: "函数是合约对外提供的行为入口。可见性控制谁能调用，状态可变性控制函数能否读链、写链或接收 ETH，修饰符则用来复用权限与条件检查。",
    analogy: "函数像一栋楼里的不同服务窗口：有的对所有人开放，有的只供内部使用；有的只回答问题，有的能修改资料，还有的可以收取费用。",
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract AccessLab {
    address public owner;
    uint256 private value;

    modifier onlyOwner() {
        require(msg.sender == owner, "Not owner");
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    function setValue(uint256 newValue) external onlyOwner {
        value = newValue;
    }

    function getValue() external view returns (uint256) {
        return value;
    }
}`,
    keyLines: [8, 9, 10, 13, 17, 21, 22],
    objectives: ["区分四种函数可见性", "理解 view、pure 与 payable", "使用 modifier 复用检查", "掌握 require 与 revert"]
  },
  4: {
    concept: "合约可以查询地址余额，也可以通过 transfer、send 或 call 发送 ETH。三种方式的气体与返回值行为不同；receive 和 fallback 决定合约如何响应特殊的 ETH 接收场景。",
    analogy: "转账像寄送现金：transfer 像只附少量备注的标准快递，call 像可以把包裹和操作说明一起交给对方的自定义快递，灵活但更需要安全检查。",
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract Vault {
    mapping(address => uint256) public balances;

    event Deposited(address indexed user, uint256 amount);

    function deposit() external payable {
        balances[msg.sender] += msg.value;
        emit Deposited(msg.sender, msg.value);
    }

    function withdraw() external {
        uint256 amount = balances[msg.sender];
        require(amount > 0, "No balance");
        balances[msg.sender] = 0;
        (bool ok, ) = msg.sender.call{value: amount}("");
        require(ok, "Transfer failed");
    }

    function getBalance() external view returns (uint256) {
        return address(this).balance;
    }
}`,
    keyLines: [11, 12, 17, 18, 20, 22, 25],
    objectives: ["理解 payable 与 msg.value", "比较 transfer、send、call", "区分 receive 与 fallback", "查询账户与合约余额"]
  },
  5: {
    concept: "重入发生在合约向外部地址转账或调用之后、关键状态尚未更新时，对方回调并再次进入同一函数。遵循检查—生效—交互顺序，或使用重入锁，可以打断这条攻击链。",
    analogy: "像在自动扣款机前反复按“确认”：如果系统已经把钱递出去，却还没把余额扣掉，就可能被同一个人连续取走还没记账的钱。",
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract ReentrancyDemo {
    mapping(address => uint256) public balances;
    bool private entered;

    modifier nonReentrant() {
        require(!entered, "Reentrant call");
        entered = true;
        _;
        entered = false;
    }

    function withdraw() external nonReentrant {
        uint256 amount = balances[msg.sender];
        require(amount > 0, "No balance");

        balances[msg.sender] = 0;
        (bool ok, ) = msg.sender.call{value: amount}("");
        require(ok, "Transfer failed");
    }

    function deposit() external payable {
        balances[msg.sender] += msg.value;
    }
}`,
    keyLines: [8, 9, 10, 13, 17, 20, 21],
    objectives: ["复现重入的调用顺序", "理解 CEI 模式", "使用 nonReentrant 锁", "识别危险的外部调用"]
  },
  6: {
    concept: "权限控制回答“谁可以执行这个操作”。onlyOwner 适合单管理者的简单场景，角色权限适合更细粒度的授权；设计时应坚持最小权限，并检查每一处敏感入口。",
    analogy: "权限像公司的门禁卡：普通员工只能进自己的办公区，财务能进入财务室，管理员可以发卡和撤卡。每张卡能开哪些门，都应该被明确记录。",
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract PermissionLab {
    address public owner;
    mapping(address => bool) public isMinter;

    event MinterUpdated(address indexed account, bool allowed);

    modifier onlyOwner() {
        require(msg.sender == owner, "Not owner");
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    function setMinter(address account, bool allowed) external onlyOwner {
        isMinter[account] = allowed;
        emit MinterUpdated(account, allowed);
    }

    function mint(address to, uint256 amount) external {
        require(isMinter[msg.sender], "Not minter");
        // Token minting logic goes here.
    }
}`,
    keyLines: [5, 10, 11, 15, 20, 23],
    objectives: ["实现 onlyOwner 修饰符", "区分 owner 与角色权限", "检查敏感函数入口", "理解最小权限原则"]
  },
  7: {
    concept: "Solidity 0.8.x 默认检查整数溢出和下溢，unchecked 会绕过检查。代理合约通过 delegatecall 把执行交给实现合约，同时使用代理的存储，因此升级时必须保持存储布局兼容。",
    analogy: "代理像一台可以更换功能模块的机器，外壳和记忆卡一直保留，换上去的新模块必须读懂旧模块留下的布局，否则就会读错档位。",
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract OverflowLab {
    uint256 public total;

    function add(uint256 amount) external {
        total += amount;
    }

    function addUnchecked(uint256 amount) external {
        unchecked {
            total += amount;
        }
    }
}

contract Proxy {
    address public implementation;

    function upgrade(address newImplementation) external {
        implementation = newImplementation;
    }

    fallback() external payable {
        address target = implementation;
        assembly {
            calldatacopy(0, 0, calldatasize())
            let result := delegatecall(gas(), target, 0, calldatasize(), 0, 0)
            returndatacopy(0, 0, returndatasize())
            switch result
            case 0 { return(0, returndatasize()) }
            default { revert(0, returndatasize()) }
        }
    }
}`,
    keyLines: [6, 7, 10, 11, 18, 21, 27, 28],
    objectives: ["理解 0.8.x 溢出检查", "认识 unchecked 的风险", "理解 delegatecall 上下文", "了解代理升级的存储约束"]
  },
  8: {
    concept: "完整审计不是只找一处可疑代码，而是先明确合约目标与信任边界，再逐项检查权限、资产流、外部调用和算术边界，最后验证漏洞并说明影响与修复建议。",
    analogy: "审计像给一栋大楼做安全检查：不能只看大门，还要检查每间房、每条走廊和每套报警装置，并把发现的问题按严重程度整理成可执行的报告。",
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract FinalVault {
    mapping(address => uint256) public balances;

    function deposit() external payable {
        balances[msg.sender] += msg.value;
    }

    function withdraw() external {
        uint256 amount = balances[msg.sender];
        require(amount > 0, "No balance");
        (bool ok, ) = msg.sender.call{value: amount}("");
        require(ok, "Transfer failed");
        balances[msg.sender] -= amount;
    }
}`,
    keyLines: [6, 12, 15, 16],
    objectives: ["建立审计检查清单", "追踪资产与状态变化", "验证漏洞触发条件", "写出修复建议"]
  }
};

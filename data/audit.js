export const auditCases = [
  {
    id: "beginner-reentrancy",
    level: "beginner",
    title: "Vault 提款中的重入漏洞",
    subtitle: "先转账、后扣款：攻击者可以在余额清零前递归调用提款。",
    difficulty: "初级",
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract SimpleVault {
    mapping(address => uint256) public balances;

    event Withdrawn(address indexed user, uint256 amount);

    function deposit() external payable {
        balances[msg.sender] += msg.value;
    }

    function withdraw() external {
        uint256 amount = balances[msg.sender];
        require(amount > 0, "Nothing to withdraw");

        (bool ok, ) = msg.sender.call{value: amount}("");
        require(ok, "ETH transfer failed");

        balances[msg.sender] -= amount;
    }
}`,
    bugLines: [20],
    findings: [
      {
        line: 20,
        title: "重入攻击：外部 call 之后才更新余额",
        severity: "高危",
        description: "第 20 行通过 call 将 ETH 交给 msg.sender，接收方可以在 receive 或 fallback 中再次调用 withdraw。由于第 27 行尚未扣除余额，递归调用仍会读到原金额；在合约还有其他用户存款时，攻击者可以重复提款并取走超额资金。",
        fix: "遵循 Checks-Effects-Interactions：先执行 require 检查，再扣除 balances[msg.sender]，最后才进行外部 call；也可叠加非重入锁作为纵深防御。"
      }
    ],
    objectives: [
      "定位外部调用与状态更新的执行顺序",
      "理解 receive/fallback 如何触发重入",
      "说明递归提款为何能绕过余额检查",
      "使用 CEI 模式修复提款逻辑"
    ]
  },
  {
    id: "advanced-raffle",
    level: "advanced",
    title: "抽奖金库的三重安全风险",
    subtitle: "同一个合约同时暴露鉴权、随机数和资金记账问题。",
    difficulty: "高级",
    code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract RaffleVault {
    address public owner;
    uint256 public constant ticketPrice = 0.01 ether;
    uint256 public prizePool;
    address[] private players;
    mapping(address => uint256) public balances;
    constructor() { owner = msg.sender; }
    function deposit() external payable {
        balances[msg.sender] += msg.value;
    }
    function buyTicket() external {
        require(balances[msg.sender] >= ticketPrice, "Low balance");
        balances[msg.sender] -= ticketPrice;
        players.push(msg.sender);
        prizePool += ticketPrice;
    }
    function draw() external {
        require(tx.origin == owner, "Not owner");
        require(players.length > 0, "No players");
        uint256 seed = uint256(keccak256(
            abi.encodePacked(block.timestamp, block.number)
        ));
        address winner = players[seed % players.length];
        uint256 amount = prizePool;
        delete players;
        prizePool = 0;
        (bool ok, ) = winner.call{value: amount}("");
        require(ok, "Payout failed");
    }
    function withdraw() external {
        uint256 amount = balances[msg.sender];
        require(amount > 0, "No balance");
        (bool ok, ) = msg.sender.call{value: amount}("");
        require(ok, "Payout failed");
        balances[msg.sender] = 0;
    }
}`,
    bugLines: [21, 23, 38],
    findings: [
      {
        line: 21,
        title: "使用 tx.origin 进行管理员鉴权",
        severity: "高危",
        description: "tx.origin 表示整笔交易最初的外部账户，而不是直接调用者。攻击者可以诱使 owner 调用恶意合约，恶意合约再以中间调用者身份调用 draw；此时 tx.origin 仍是 owner，授权检查被绕过，攻击者可以触发本应仅限管理员执行的抽奖。",
        fix: "管理员鉴权只使用 msg.sender，例如 require(msg.sender == owner, \"Not owner\")，并可通过 onlyOwner 修饰器统一保护管理函数。"
      },
      {
        line: 23,
        title: "使用可预测的区块信息生成中奖号码",
        severity: "高危",
        description: "seed 只由 block.timestamp 和 block.number 计算，二者都不是秘密随机源。攻击者能够在交易执行时计算候选结果，出块者也可能影响时间戳，从而操纵 players[seed % players.length] 选出的中奖者并谋取奖池。",
        fix: "不要用区块属性实现抽奖。采用带承诺与验证的随机数方案，例如 Chainlink VRF，将随机数请求、回调验证和中奖者选择分开处理。"
      },
      {
        line: 38,
        title: "提款余额在外部 call 之后才清零",
        severity: "高危",
        description: "第 38 行先向 msg.sender 转账，第 40 行才把余额清零。恶意接收合约可以在回调中递归调用 withdraw，每次读取到尚未清零的余额，从而重复提款并耗尽金库中其他用户的资金。",
        fix: "在外部 call 之前将 balances[msg.sender] 清零，再转账；使用 nonReentrant 修饰器可进一步阻止递归进入。"
      }
    ],
    objectives: [
      "区分 msg.sender 与 tx.origin 的鉴权语义",
      "识别基于区块信息的弱随机数",
      "追踪抽奖奖池与用户余额的变化顺序",
      "为三个漏洞分别制定修复方案"
    ]
  }
];

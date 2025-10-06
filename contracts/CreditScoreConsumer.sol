// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface ICreditScoreOracle {
    function requestCreditScore(address target) external returns (uint256);
    function getScore(address target) external view returns (uint256 score, uint256 timestamp, bool exists);
}

/**
 * @title CreditScoreConsumer
 * @notice Example contract that consumes credit scores from the oracle
 * @dev Demonstrates how to request and use credit scores in a smart contract
 */
contract CreditScoreConsumer {
    ICreditScoreOracle public oracle;
    address public owner;

    struct ScoreRequest {
        address target;
        uint256 oracleRequestId;
        uint256 timestamp;
    }

    mapping(address => ScoreRequest) public myRequests;
    mapping(address => bool) public hasRequestedScore;

    event ScoreRequested(address indexed target, uint256 indexed requestId);
    event ScoreRetrieved(address indexed target, uint256 score);

    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner");
        _;
    }

    constructor(address oracleAddress) {
        require(oracleAddress != address(0), "Invalid oracle address");
        oracle = ICreditScoreOracle(oracleAddress);
        owner = msg.sender;
    }

    /**
     * @notice Request a credit score for an address
     * @param target The address to score
     */
    function requestScore(address target) external returns (uint256) {
        require(target != address(0), "Invalid target");

        uint256 requestId = oracle.requestCreditScore(target);

        myRequests[target] = ScoreRequest({
            target: target,
            oracleRequestId: requestId,
            timestamp: block.timestamp
        });

        hasRequestedScore[target] = true;

        emit ScoreRequested(target, requestId);

        return requestId;
    }

    /**
     * @notice Retrieve the credit score for an address from the oracle
     * @param target The address to query
     * @return score The credit score
     * @return timestamp When it was computed
     * @return exists Whether the score exists
     */
    function getScore(address target) 
        external 
        view 
        returns (uint256 score, uint256 timestamp, bool exists) 
    {
        return oracle.getScore(target);
    }

    /**
     * @notice Check if a score meets a minimum threshold
     * @param target The address to check
     * @param minScore The minimum required score
     * @return meetsThreshold Whether the score meets the threshold
     */
    function checkCreditThreshold(address target, uint256 minScore) 
        external 
        view 
        returns (bool meetsThreshold) 
    {
        (uint256 score, , bool exists) = oracle.getScore(target);
        return exists && score >= minScore;
    }

    /**
     * @notice Example function that requires a minimum credit score
     * @param minScore The minimum credit score required
     */
    function performActionWithCreditCheck(uint256 minScore) external view returns (string memory) {
        (uint256 score, , bool exists) = oracle.getScore(msg.sender);
        
        require(exists, "No credit score found. Please request one first.");
        require(score >= minScore, "Credit score too low");

        return "Action approved!";
    }

    /**
     * @notice Update the oracle address
     * @param newOracle The new oracle contract address
     */
    function updateOracle(address newOracle) external onlyOwner {
        require(newOracle != address(0), "Invalid oracle address");
        oracle = ICreditScoreOracle(newOracle);
    }
}

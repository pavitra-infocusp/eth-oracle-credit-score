// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title CreditScoreOracle
 * @notice Oracle contract that processes credit score requests for Ethereum addresses
 * @dev Implements a simple request-response pattern with a single trusted oracle operator
 */
contract CreditScoreOracle {
    address public owner;
    address public oracleOperator;
    uint256 private requestCounter;

    struct Request {
        uint256 requestId;
        address target;
        address requester;
        uint256 timestamp;
        bool fulfilled;
    }

    struct Score {
        uint256 score;
        uint256 timestamp;
        bool exists;
    }

    // Mappings
    mapping(uint256 => Request) public requests;
    mapping(address => Score) public scores;
    mapping(address => uint256) public latestRequestId;

    // Events
    event CreditScoreRequested(
        uint256 indexed requestId,
        address indexed target,
        address indexed requester,
        uint256 timestamp
    );

    event CreditScoreFulfilled(
        uint256 indexed requestId,
        address indexed target,
        uint256 score,
        uint256 timestamp
    );

    event OracleOperatorUpdated(
        address indexed oldOperator,
        address indexed newOperator
    );

    // Modifiers
    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can call this");
        _;
    }

    modifier onlyOracle() {
        require(msg.sender == oracleOperator, "Only oracle can fulfill");
        _;
    }

    constructor() {
        owner = msg.sender;
        oracleOperator = msg.sender;
        requestCounter = 0;
    }

    /**
     * @notice Request a credit score for a target address
     * @param target The Ethereum address to score
     * @return requestId The unique identifier for this request
     */
    function requestCreditScore(address target) external returns (uint256) {
        require(target != address(0), "Invalid target address");

        requestCounter++;
        uint256 requestId = requestCounter;

        requests[requestId] = Request({
            requestId: requestId,
            target: target,
            requester: msg.sender,
            timestamp: block.timestamp,
            fulfilled: false
        });

        latestRequestId[target] = requestId;

        emit CreditScoreRequested(requestId, target, msg.sender, block.timestamp);

        return requestId;
    }

    /**
     * @notice Fulfill a credit score request (oracle only)
     * @param requestId The request ID to fulfill
     * @param score The computed credit score (0-1000)
     */
    function fulfillCreditScore(uint256 requestId, uint256 score) external onlyOracle {
        require(requestId > 0 && requestId <= requestCounter, "Invalid request ID");
        require(!requests[requestId].fulfilled, "Request already fulfilled");
        require(score <= 1000, "Score must be between 0 and 1000");

        Request storage request = requests[requestId];
        request.fulfilled = true;

        scores[request.target] = Score({
            score: score,
            timestamp: block.timestamp,
            exists: true
        });

        emit CreditScoreFulfilled(requestId, request.target, score, block.timestamp);
    }

    /**
     * @notice Get the latest credit score for an address
     * @param target The address to query
     * @return score The credit score (0-1000)
     * @return timestamp When the score was computed
     * @return exists Whether a score exists for this address
     */
    function getScore(address target) 
        external 
        view 
        returns (uint256 score, uint256 timestamp, bool exists) 
    {
        Score memory s = scores[target];
        return (s.score, s.timestamp, s.exists);
    }

    /**
     * @notice Get request details
     * @param requestId The request ID to query
     */
    function getRequest(uint256 requestId)
        external
        view
        returns (
            address target,
            address requester,
            uint256 timestamp,
            bool fulfilled
        )
    {
        Request memory req = requests[requestId];
        return (req.target, req.requester, req.timestamp, req.fulfilled);
    }

    /**
     * @notice Update the oracle operator address
     * @param newOperator The new oracle operator address
     */
    function setOracleOperator(address newOperator) external onlyOwner {
        require(newOperator != address(0), "Invalid operator address");
        address oldOperator = oracleOperator;
        oracleOperator = newOperator;
        emit OracleOperatorUpdated(oldOperator, newOperator);
    }

    /**
     * @notice Get the total number of requests
     */
    function getRequestCount() external view returns (uint256) {
        return requestCounter;
    }
}

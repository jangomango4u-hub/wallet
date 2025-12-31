// server.js - Backend for Real Solana Token Creation
const express = require('express');
const cors = require('cors');
const { Connection, Keypair, PublicKey, Transaction, SystemProgram } = require('@solana/web3.js');
const { createMint, getOrCreateAssociatedTokenAccount, mintTo, transfer } = require('@solana/spl-token');
const bs58 = require('bs58');
const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Configuration
const RPC_URL = 'https://api.devnet.solana.com';
const connection = new Connection(RPC_URL, 'confirmed');

// In-memory storage (in production, use database)
const tokensDB = [];
const airdropsDB = [];

// Server wallet (for demo - in production, use secure key management)
let serverWallet = Keypair.generate();
console.log('Server Wallet:', serverWallet.publicKey.toString());

// API Endpoints
app.post('/api/create-token', async (req, res) => {
    try {
        const { name, symbol, supply, decimals, creatorWallet, initialDist } = req.body;
        
        console.log('Creating token:', { name, symbol, supply, decimals, creatorWallet });
        
        // Convert creator wallet to PublicKey
        const creatorPublicKey = new PublicKey(creatorWallet);
        
        // Generate token mint keypair
        const tokenMint = Keypair.generate();
        
        // Create transaction
        const transaction = new Transaction();
        
        // Add rent exemption for mint account
        const mintRent = await connection.getMinimumBalanceForRentExemption(82); // Mint account size
        
        transaction.add(
            SystemProgram.createAccount({
                fromPubkey: creatorPublicKey,
                newAccountPubkey: tokenMint.publicKey,
                lamports: mintRent,
                space: 82,
                programId: new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA')
            })
        );
        
        // Initialize mint
        transaction.add(
            await createMint(
                connection,
                serverWallet, // Using server wallet for initialization (demo)
                tokenMint.publicKey,
                creatorPublicKey, // mint authority
                creatorPublicKey, // freeze authority
                decimals || 9
            )
        );
        
        // Create creator's token account
        const creatorTokenAccount = await getOrCreateAssociatedTokenAccount(
            connection,
            serverWallet,
            tokenMint.publicKey,
            creatorPublicKey
        );
        
        // Mint initial supply to creator
        const mintAmount = BigInt(initialDist || supply) * BigInt(10 ** (decimals || 9));
        await mintTo(
            connection,
            serverWallet,
            tokenMint.publicKey,
            creatorTokenAccount.address,
            serverWallet,
            mintAmount
        );
        
        // Save token info
        const tokenInfo = {
            id: Date.now(),
            name,
            symbol: symbol.toUpperCase(),
            address: tokenMint.publicKey.toString(),
            supply,
            decimals: decimals || 9,
            creator: creatorWallet,
            createdAt: new Date().toISOString(),
            mintAuthority: creatorPublicKey.toString(),
            freezeAuthority: creatorPublicKey.toString()
        };
        
        tokensDB.push(tokenInfo);
        
        res.json({
            success: true,
            message: 'Token created successfully',
            tokenAddress: tokenMint.publicKey.toString(),
            signature: 'simulated_transaction_' + Date.now(),
            tokenInfo
        });
        
    } catch (error) {
        console.error('Token creation error:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

app.post('/api/airdrop', async (req, res) => {
    try {
        const { tokenAddress, recipientWallet, amount, senderWallet } = req.body;
        
        console.log('Airdropping:', { tokenAddress, recipientWallet, amount });
        
        // Convert addresses to PublicKeys
        const tokenMint = new PublicKey(tokenAddress);
        const recipient = new PublicKey(recipientWallet);
        const sender = new PublicKey(senderWallet);
        
        // Get sender's token account
        const senderTokenAccount = await getOrCreateAssociatedTokenAccount(
            connection,
            serverWallet,
            tokenMint,
            sender
        );
        
        // Get or create recipient's token account
        const recipientTokenAccount = await getOrCreateAssociatedTokenAccount(
            connection,
            serverWallet,
            tokenMint,
            recipient
        );
        
        // Find token decimals
        const token = tokensDB.find(t => t.address === tokenAddress);
        const decimals = token ? token.decimals : 9;
        
        // Transfer tokens
        const transferAmount = BigInt(amount) * BigInt(10 ** decimals);
        
        // Note: In production, sender would sign this transaction
        // For demo, using server wallet
        await transfer(
            connection,
            serverWallet,
            senderTokenAccount.address,
            recipientTokenAccount.address,
            serverWallet,
            transferAmount
        );
        
        // Save airdrop record
        const airdropRecord = {
            id: Date.now(),
            token: tokenAddress,
            recipient: recipientWallet,
            amount,
            sender: senderWallet,
            timestamp: new Date().toISOString(),
            status: 'success'
        };
        
        airdropsDB.push(airdropRecord);
        
        res.json({
            success: true,
            message: 'Airdrop successful',
            signature: 'simulated_airdrop_' + Date.now()
        });
        
    } catch (error) {
        console.error('Airdrop error:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

app.get('/api/tokens', (req, res) => {
    res.json({
        success: true,
        tokens: tokensDB
    });
});

app.get('/api/airdrops', (req, res) => {
    res.json({
        success: true,
        airdrops: airdropsDB
    });
});

// Health check
app.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        serverWallet: serverWallet.publicKey.toString(),
        tokensCount: tokensDB.length,
        airdropsCount: airdropsDB.length
    });
});

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🚀 Backend server running on http://localhost:${PORT}`);
    console.log(`💰 Server wallet: ${serverWallet.publicKey.toString()}`);
    console.log(`🔗 RPC: ${RPC_URL}`);
});
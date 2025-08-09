import React, { useState, useEffect } from 'react';
import { 
  FaNetworkWired, 
  FaDatabase, 
  FaLink, 
  FaCheckCircle, 
  FaExclamationTriangle,
  FaPlus,
  FaExchangeAlt,
  FaStar,
  FaEye,
  FaCog,
  FaHistory,
  FaQrcode,
  FaCopy,
  FaExternalLinkAlt,
  FaWallet,
  FaSpinner
} from 'react-icons/fa';
import { blockchainService, BLOCKCHAIN_CONFIG, BlockchainSensor } from '../services/blockchain';
import LoadingSpinner from './LoadingSpinner';

const BlockchainManagement: React.FC = () => {
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [registryStats, setRegistryStats] = useState<any>(null);
  const [recentRegistrations, setRecentRegistrations] = useState<any[]>([]);
  const [userSensors, setUserSensors] = useState<BlockchainSensor[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'sensors' | 'register' | 'transfer' | 'trust'>('overview');
  
  // Wallet and transaction states
  const [walletAddress, setWalletAddress] = useState<string>('');
  const [isWalletConnected, setIsWalletConnected] = useState<boolean>(false);
  const [isTransactionPending, setIsTransactionPending] = useState<boolean>(false);
  const [lastTransaction, setLastTransaction] = useState<any>(null);

  // Form states
  const [sensorId, setSensorId] = useState('');
  const [sensorType, setSensorType] = useState('air_quality');
  const [transferAddress, setTransferAddress] = useState('');
  const [selectedSensor, setSelectedSensor] = useState<BlockchainSensor | null>(null);
  const [newTrustScore, setNewTrustScore] = useState(50);

  // Initialize blockchain connection and fetch data
  useEffect(() => {
    const initializeBlockchain = async () => {
      try {
        setIsLoading(true);
        setError(null);

        // Test connection by fetching registry stats
        const stats = await blockchainService.getRegistryStats();
        setRegistryStats(stats);
        setIsConnected(true);

        // Fetch recent registrations
        const registrations = await blockchainService.getRecentRegistrations(10);
        setRecentRegistrations(registrations);

        // Check if user has a stored wallet address
        const storedAddress = localStorage.getItem('ecochain-wallet-address');
        if (storedAddress) {
          setWalletAddress(storedAddress);
          setIsWalletConnected(true);
          await fetchUserSensors(storedAddress);
        }

      } catch (err) {
        console.error('Blockchain connection error:', err);
        setError('Failed to connect to Sui testnet. Please check your internet connection and try again.');
        setIsConnected(false);
      } finally {
        setIsLoading(false);
      }
    };

    initializeBlockchain();
  }, []);

  // Fetch user sensors
  const fetchUserSensors = async (address: string) => {
    try {
      const sensors = await blockchainService.getSensorsByOwner(address);
      setUserSensors(sensors);
    } catch (error) {
      console.error('Error fetching user sensors:', error);
      setUserSensors([]);
    }
  };

  // Check wallet balance (for demo purposes)
  const checkWalletBalance = async (address: string) => {
    try {
      // This would normally check the actual balance on Sui
      // For demo purposes, we'll show a message about funding
      return 'Demo wallet - needs funding';
    } catch (error) {
      console.error('Error checking balance:', error);
      return 'Unable to check balance';
    }
  };

  // Connect wallet (simulate zkLogin for now)
  const connectWallet = async () => {
    try {
      // For demo purposes, generate a consistent keypair and address
      // In production, this would integrate with Sui zkLogin
      const { Ed25519Keypair } = await import('@mysten/sui.js/keypairs/ed25519');
      
      // Use a consistent seed for demo purposes
      const seed = new Uint8Array([
        0x67, 0x73, 0x6b, 0x70, 0x72, 0x69, 0x76, 0x6b, 0x65, 0x79, 0x20, 0x74, 0x6f, 0x20, 0x73, 0x69,
        0x67, 0x6e, 0x20, 0x74, 0x72, 0x61, 0x6e, 0x73, 0x61, 0x63, 0x74, 0x69, 0x6f, 0x6e, 0x73, 0x20
      ]);
      
      const demoKeypair = Ed25519Keypair.fromSecretKey(seed);
      const demoAddress = demoKeypair.getPublicKey().toSuiAddress();
      
      // Store the keypair in localStorage for consistent use
      localStorage.setItem('ecochain-demo-keypair', JSON.stringify(Array.from(seed)));
      
      setWalletAddress(demoAddress);
      setIsWalletConnected(true);
      localStorage.setItem('ecochain-wallet-address', demoAddress);
      
      // Fetch user's sensors
      await fetchUserSensors(demoAddress);
      
      // Show success message
      alert(`Wallet connected successfully!\nAddress: ${demoAddress.slice(0, 8)}...${demoAddress.slice(-8)}\n\nNote: This is a demo address for testing. You may need to fund it with testnet SUI tokens from a faucet.`);
      
    } catch (error) {
      console.error('Error connecting wallet:', error);
      alert('Failed to connect wallet. Please try again.');
    }
  };

  // Disconnect wallet
  const disconnectWallet = () => {
    setWalletAddress('');
    setIsWalletConnected(false);
    setUserSensors([]);
    localStorage.removeItem('ecochain-wallet-address');
    localStorage.removeItem('ecochain-demo-keypair');
  };

  // Register a new sensor
  const handleRegisterSensor = async () => {
    if (!sensorId.trim() || !isWalletConnected) {
      alert('Please enter a sensor ID and connect your wallet first');
      return;
    }

    try {
      setIsTransactionPending(true);
      setError(null);

      // Create a demo keypair for testing (consistent for demo address)
      // In production, this would use the user's actual wallet keypair
      const { Ed25519Keypair } = await import('@mysten/sui.js/keypairs/ed25519');
      const demoKeypair = Ed25519Keypair.fromSecretKey(
        new Uint8Array([
          0x67, 0x73, 0x6b, 0x70, 0x72, 0x69, 0x76, 0x6b, 0x65, 0x79, 0x20, 0x74, 0x6f, 0x20, 0x73, 0x69,
          0x67, 0x6e, 0x20, 0x74, 0x72, 0x61, 0x6e, 0x73, 0x61, 0x63, 0x74, 0x69, 0x6f, 0x6e, 0x73, 0x20
        ])
      );
      
      // Register sensor on blockchain
      const result = await blockchainService.registerSensor(sensorId, sensorType, demoKeypair);
      
      if (result.success) {
        setLastTransaction({
          type: 'Sensor Registration',
          digest: result.digest,
          timestamp: Date.now()
        });
        
        alert(`Sensor registered successfully on Sui testnet!\nTransaction: ${result.digest.slice(0, 8)}...\n\nSensor ID: ${sensorId}\nType: ${sensorType}\n\nNote: This transaction was executed on the actual Sui testnet.`);
        
        // Clear form and refresh data
        setSensorId('');
        setSensorType('air_quality');
        await fetchUserSensors(walletAddress);
        
        // Refresh recent registrations
        const registrations = await blockchainService.getRecentRegistrations(10);
        setRecentRegistrations(registrations);
        
        // Refresh registry stats
        const stats = await blockchainService.getRegistryStats();
        setRegistryStats(stats);
        
      } else {
        throw new Error(result.error || 'Registration failed');
      }
      
    } catch (error) {
      console.error('Error registering sensor:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      setError(`Failed to register sensor: ${errorMessage}`);
      
      // Provide helpful guidance for common errors
      if (errorMessage.includes('No valid gas coins') || errorMessage.includes('insufficient balance')) {
        alert(`Error registering sensor: ${errorMessage}\n\nTo fix this:\n1. Visit https://discord.gg/sui and use /faucet ${walletAddress}\n2. Or use https://suiexplorer.com/faucet\n3. Wait for tokens to arrive, then try again.`);
      } else {
        alert(`Error registering sensor: ${errorMessage}`);
      }
    } finally {
      setIsTransactionPending(false);
    }
  };

  // Transfer sensor ownership
  const handleTransferSensor = async () => {
    if (!selectedSensor || !transferAddress.trim() || !isWalletConnected) {
      alert('Please select a sensor, enter transfer address, and ensure wallet is connected');
      return;
    }

    try {
      setIsTransactionPending(true);
      setError(null);

      // Get the stored demo keypair for consistent transactions
      const { Ed25519Keypair } = await import('@mysten/sui.js/keypairs/ed25519');
      const storedSeed = localStorage.getItem('ecochain-demo-keypair');
      if (!storedSeed) {
        throw new Error('Demo keypair not found. Please reconnect your wallet.');
      }
      const demoKeypair = Ed25519Keypair.fromSecretKey(new Uint8Array(JSON.parse(storedSeed)));
      
      // Transfer sensor on blockchain
      const result = await blockchainService.transferSensor(selectedSensor.id, transferAddress, demoKeypair);
      
      if (result.success) {
        setLastTransaction({
          type: 'Sensor Transfer',
          digest: result.digest,
          timestamp: Date.now()
        });
        
        alert(`Sensor transferred successfully on Sui testnet!\nTransaction: ${result.digest.slice(0, 8)}...\n\nSensor: ${selectedSensor.sensorId}\nTo: ${transferAddress.slice(0, 8)}...\n\nNote: This transaction was executed on the actual Sui testnet.`);
        
        // Clear form and refresh data
        setSelectedSensor(null);
        setTransferAddress('');
        await fetchUserSensors(walletAddress);
        
      } else {
        throw new Error(result.error || 'Transfer failed');
      }
      
    } catch (error) {
      console.error('Error transferring sensor:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      setError(`Failed to transfer sensor: ${errorMessage}`);
      
      // Provide helpful guidance for common errors
      if (errorMessage.includes('No valid gas coins') || errorMessage.includes('insufficient balance')) {
        alert(`Error transferring sensor: ${errorMessage}\n\nTo fix this:\n1. Visit https://discord.gg/sui and use /faucet ${walletAddress}\n2. Or use https://suiexplorer.com/faucet\n3. Wait for tokens to arrive, then try again.`);
      } else {
        alert(`Error transferring sensor: ${errorMessage}`);
      }
    } finally {
      setIsTransactionPending(false);
    }
  };

  // Update sensor trust score
  const handleUpdateTrustScore = async () => {
    if (!selectedSensor || !isWalletConnected) {
      alert('Please select a sensor and ensure wallet is connected');
      return;
    }

    if (newTrustScore < 0 || newTrustScore > 100) {
      alert('Trust score must be between 0 and 100');
      return;
    }

    try {
      setIsTransactionPending(true);
      setError(null);

      // Get the stored demo keypair for consistent transactions
      const { Ed25519Keypair } = await import('@mysten/sui.js/keypairs/ed25519');
      const storedSeed = localStorage.getItem('ecochain-demo-keypair');
      if (!storedSeed) {
        throw new Error('Demo keypair not found. Please reconnect your wallet.');
      }
      const demoKeypair = Ed25519Keypair.fromSecretKey(new Uint8Array(JSON.parse(storedSeed)));
      
      // Update trust score on blockchain
      const result = await blockchainService.updateTrustScore(selectedSensor.id, newTrustScore, demoKeypair);
      
      if (result.success) {
        setLastTransaction({
          type: 'Trust Score Update',
          digest: result.digest,
          timestamp: Date.now()
        });
        
        alert(`Trust score updated successfully on Sui testnet!\nTransaction: ${result.digest.slice(0, 8)}...\n\nSensor: ${selectedSensor.sensorId}\nNew Score: ${newTrustScore}/100\n\nNote: This transaction was executed on the actual Sui testnet.`);
        
        // Clear form and refresh data
        setSelectedSensor(null);
        setNewTrustScore(50);
        await fetchUserSensors(walletAddress);
        
      } else {
        throw new Error(result.error || 'Update failed');
      }
      
    } catch (error) {
      console.error('Error updating trust score:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      setError(`Failed to update trust score: ${errorMessage}`);
      
      // Provide helpful guidance for common errors
      if (errorMessage.includes('No valid gas coins') || errorMessage.includes('insufficient balance')) {
        alert(`Error updating trust score: ${errorMessage}\n\nTo fix this:\n1. Visit https://discord.gg/sui and use /faucet ${walletAddress}\n2. Or use https://suiexplorer.com/faucet\n3. Wait for tokens to arrive, then try again.`);
      } else {
        alert(`Error updating trust score: ${errorMessage}`);
      }
    } finally {
      setIsTransactionPending(false);
    }
  };

  // Copy to clipboard
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert('Copied to clipboard!');
  };

  // View transaction on Sui Explorer
  const viewTransaction = (digest: string) => {
    const explorerUrl = `https://suiexplorer.com/txblock/${digest}?network=testnet`;
    window.open(explorerUrl, '_blank');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <LoadingSpinner size="lg" />
          <p className="mt-4 text-gray-600">Connecting to Sui testnet...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="backdrop-blur-md bg-white/10 rounded-2xl p-8 border border-white/20 shadow-xl">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold text-gray-800 mb-2">Sui Blockchain Management</h2>
            <p className="text-gray-600 text-lg">Manage environmental sensors on Sui testnet</p>
            <div className="flex items-center space-x-4 mt-4 text-sm text-gray-500">
              <div className="flex items-center space-x-2">
                <FaNetworkWired className={`h-4 w-4 ${isConnected ? 'text-green-500' : 'text-red-500'}`} />
                <span>{isConnected ? 'Connected to Sui Testnet' : 'Disconnected'}</span>
              </div>
              <div className="flex items-center space-x-2">
                <FaDatabase className="h-4 w-4" />
                <span>Package: {BLOCKCHAIN_CONFIG.PACKAGE_ID.slice(0, 8)}...</span>
              </div>
            </div>
          </div>
          <div className="hidden md:block">
            <div className={`p-3 rounded-lg ${isConnected ? 'bg-green-100' : 'bg-red-100'}`}>
              <FaQrcode className={`h-16 w-16 ${isConnected ? 'text-green-600' : 'text-red-600'}`} />
            </div>
          </div>
        </div>
      </div>

      {/* Wallet Connection */}
      <div className="backdrop-blur-md bg-white/10 rounded-xl border border-white/20 shadow-lg">
        <div className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-800 mb-2">Wallet Connection</h3>
              <p className="text-gray-600 text-sm">Connect your wallet to interact with Sui testnet</p>
            </div>
            <div className="flex items-center space-x-4">
              {isWalletConnected ? (
                <>
                  <div className="text-sm text-gray-600">
                    <span className="font-mono">{walletAddress.slice(0, 8)}...{walletAddress.slice(-8)}</span>
                  </div>
                  <button
                    onClick={disconnectWallet}
                    className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                  >
                    Disconnect
                  </button>
                </>
              ) : (
                <button
                  onClick={connectWallet}
                  className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors flex items-center space-x-2"
                >
                  <FaWallet className="h-4 w-4" />
                  <span>Connect Wallet</span>
                </button>
              )}
            </div>
          </div>
          
          {/* Funding Information */}
          {isWalletConnected && (
            <div className="mt-4 p-4 bg-yellow-50/10 rounded-lg border border-yellow-200/20">
              <div className="flex items-start space-x-3">
                <FaExclamationTriangle className="text-yellow-500 h-5 w-5 mt-0.5 flex-shrink-0" />
                <div className="text-sm">
                  <h4 className="font-medium text-yellow-800">Demo Wallet Funding Required</h4>
                  <p className="text-yellow-700 mt-1">
                    This is a demo wallet address. To perform transactions on Sui testnet, you need to fund it with SUI tokens.
                  </p>
                  <div className="mt-2 space-y-1 text-xs text-yellow-600">
                    <p>• Visit <a href="https://discord.gg/sui" target="_blank" rel="noopener noreferrer" className="underline hover:text-yellow-800">Sui Discord</a> and use <code className="bg-yellow-100 px-1 rounded">/faucet {walletAddress}</code></p>
                    <p>• Or use the <a href="https://suiexplorer.com/faucet" target="_blank" rel="noopener noreferrer" className="underline hover:text-yellow-800">Sui Explorer Faucet</a></p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="backdrop-blur-md bg-white/10 rounded-xl border border-white/20 shadow-lg">
        <div className="flex space-x-1 p-2">
          {[
            { id: 'overview', label: 'Overview', icon: FaEye },
            { id: 'sensors', label: 'My Sensors', icon: FaDatabase },
            { id: 'register', label: 'Register Sensor', icon: FaPlus },
            { id: 'transfer', label: 'Transfer', icon: FaExchangeAlt },
            { id: 'trust', label: 'Trust Scores', icon: FaStar }
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                  activeTab === tab.id
                    ? 'bg-blue-500 text-white shadow-lg'
                    : 'text-gray-600 hover:bg-white/10'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="backdrop-blur-md bg-red-50/10 rounded-xl p-6 border border-red-200/20 shadow-lg">
          <div className="flex items-center space-x-3">
            <FaExclamationTriangle className="text-red-500 h-6 w-6" />
            <div>
              <h3 className="text-red-800 font-semibold">Error</h3>
              <p className="text-red-700 text-sm">{error}</p>
            </div>
          </div>
        </div>
      )}

      {/* Transaction Status */}
      {isTransactionPending && (
        <div className="backdrop-blur-md bg-blue-50/10 rounded-xl p-6 border border-blue-200/20 shadow-lg">
          <div className="flex items-center space-x-3">
            <FaSpinner className="text-blue-500 h-6 w-6 animate-spin" />
            <div>
              <h3 className="text-blue-800 font-semibold">Transaction Pending</h3>
              <p className="text-blue-700 text-sm">Processing your transaction on Sui testnet...</p>
            </div>
          </div>
        </div>
      )}

      {/* Last Transaction */}
      {lastTransaction && (
        <div className="backdrop-blur-md bg-green-50/10 rounded-xl p-6 border border-green-200/20 shadow-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <FaCheckCircle className="text-green-500 h-6 w-6" />
              <div>
                <h3 className="text-green-800 font-semibold">Transaction Successful</h3>
                <p className="text-green-700 text-sm">
                  {lastTransaction.type} completed at {new Date(lastTransaction.timestamp).toLocaleTimeString()}
                </p>
                <p className="text-green-600 text-xs font-mono mt-1">
                  {lastTransaction.digest.slice(0, 16)}...
                </p>
              </div>
            </div>
            <button
              onClick={() => viewTransaction(lastTransaction.digest)}
              className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors flex items-center space-x-2"
            >
              <FaExternalLinkAlt className="h-4 w-4" />
              <span>View on Explorer</span>
            </button>
          </div>
        </div>
      )}

      {/* Tab Content */}
      <div className="backdrop-blur-md bg-white/10 rounded-2xl p-6 border border-white/20 shadow-xl">
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <h3 className="text-2xl font-bold text-gray-800 mb-6">Blockchain Overview</h3>
            
            {/* Network Status */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-4 bg-gradient-to-r from-blue-50 to-cyan-50 rounded-lg border border-blue-200">
                <div className="flex items-center space-x-3 mb-3">
                  <FaNetworkWired className="text-blue-500 h-6 w-6" />
                  <h4 className="font-semibold text-blue-800">Network Status</h4>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Network:</span>
                    <span className="font-mono text-blue-600">{BLOCKCHAIN_CONFIG.NETWORK}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Status:</span>
                    <span className={`font-medium ${isConnected ? 'text-green-600' : 'text-red-600'}`}>
                      {isConnected ? 'Connected' : 'Disconnected'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg border border-purple-200">
                <div className="flex items-center space-x-3 mb-3">
                  <FaDatabase className="text-purple-500 h-6 w-6" />
                  <h4 className="font-semibold text-purple-800">Registry Stats</h4>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Total Sensors:</span>
                    <span className="font-semibold text-purple-600">
                      {registryStats?.totalSensors || 0}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Your Sensors:</span>
                    <span className="font-semibold text-purple-600">{userSensors.length}</span>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg border border-green-200">
                <div className="flex items-center space-x-3 mb-3">
                  <FaLink className="text-green-500 h-6 w-6" />
                  <h4 className="font-semibold text-green-800">Contract Info</h4>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Package ID:</span>
                    <button
                      onClick={() => copyToClipboard(BLOCKCHAIN_CONFIG.PACKAGE_ID)}
                      className="font-mono text-green-600 hover:underline flex items-center space-x-1"
                    >
                      <span>{BLOCKCHAIN_CONFIG.PACKAGE_ID.slice(0, 8)}...</span>
                      <FaCopy className="h-3 w-3" />
                    </button>
                  </div>
                  <div className="flex justify-between">
                    <span>Registry ID:</span>
                    <button
                      onClick={() => copyToClipboard(BLOCKCHAIN_CONFIG.SENSOR_REGISTRY_ID)}
                      className="font-mono text-green-600 hover:underline flex items-center space-x-1"
                    >
                      <span>{BLOCKCHAIN_CONFIG.SENSOR_REGISTRY_ID.slice(0, 8)}...</span>
                      <FaCopy className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Recent Activity */}
            <div className="mt-8">
              <h4 className="text-lg font-semibold text-gray-800 mb-4">Recent Activity</h4>
              {recentRegistrations.length > 0 ? (
                <div className="space-y-3">
                  {recentRegistrations.slice(0, 5).map((registration, index) => (
                    <div key={index} className="p-3 bg-green-50/50 border border-green-200/50 rounded-lg">
                      <div className="flex justify-between items-start">
                        <div>
                          <span className="font-medium text-green-800">
                            {registration.sensorType} sensor registered
                          </span>
                          <div className="text-green-600 text-sm mt-1">
                            ID: {registration.sensorId}
                          </div>
                          <div className="text-green-500 text-xs mt-1">
                            Owner: {registration.owner.slice(0, 8)}...{registration.owner.slice(-8)}
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="text-green-500 text-xs">
                            {new Date(Number(registration.timestamp) * 1000).toLocaleDateString()}
                          </span>
                          <div className="text-green-400 text-xs mt-1">
                            {registration.transactionDigest.slice(0, 8)}...
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <FaHistory className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No recent activity on testnet</p>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'sensors' && (
          <div className="space-y-6">
            <h3 className="text-2xl font-bold text-gray-800 mb-6">My Sensors</h3>
            
            {!isWalletConnected ? (
              <div className="text-center py-12">
                <FaWallet className="h-16 w-16 mx-auto mb-4 text-gray-400" />
                <h4 className="text-lg font-semibold text-gray-600 mb-2">Wallet Not Connected</h4>
                <p className="text-gray-500 mb-4">Connect your wallet to view your sensors on Sui testnet.</p>
                <button
                  onClick={connectWallet}
                  className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                >
                  Connect Wallet
                </button>
              </div>
            ) : userSensors.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {userSensors.map((sensor) => (
                  <div key={sensor.id} className="p-4 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-lg border border-indigo-200">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="font-semibold text-indigo-800">{sensor.sensorType}</h4>
                      <div className={`px-2 py-1 rounded-full text-xs font-medium ${
                        sensor.status === 0 ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {sensor.status === 0 ? 'Active' : 'Inactive'}
                      </div>
                    </div>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span>Sensor ID:</span>
                        <span className="font-mono text-indigo-600">{sensor.sensorId}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Trust Score:</span>
                        <span className="font-semibold text-indigo-600">{sensor.trustScore}/100</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Registered:</span>
                        <span className="text-indigo-600">
                          {new Date(sensor.registeredAt * 1000).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Object ID:</span>
                        <span className="font-mono text-indigo-500 text-xs">
                          {sensor.id.slice(0, 8)}...
                        </span>
                      </div>
                    </div>
                    <div className="mt-4 flex space-x-2">
                      <button
                        onClick={() => {
                          setSelectedSensor(sensor);
                          setActiveTab('transfer');
                        }}
                        className="flex-1 px-3 py-1 bg-indigo-500 text-white rounded text-xs hover:bg-indigo-600 transition-colors"
                      >
                        Transfer
                      </button>
                      <button
                        onClick={() => {
                          setSelectedSensor(sensor);
                          setNewTrustScore(sensor.trustScore);
                          setActiveTab('trust');
                        }}
                        className="flex-1 px-3 py-1 bg-purple-500 text-white rounded text-xs hover:bg-purple-600 transition-colors"
                      >
                        Trust Score
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <FaDatabase className="h-16 w-16 mx-auto mb-4 text-gray-400" />
                <h4 className="text-lg font-semibold text-gray-600 mb-2">No Sensors Found</h4>
                <p className="text-gray-500 mb-4">You haven't registered any sensors on Sui testnet yet.</p>
                <button
                  onClick={() => setActiveTab('register')}
                  className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                >
                  Register Your First Sensor
                </button>
              </div>
            )}
          </div>
        )}

        {activeTab === 'register' && (
          <div className="space-y-6">
            <h3 className="text-2xl font-bold text-gray-800 mb-6">Register New Sensor</h3>
            
            {!isWalletConnected ? (
              <div className="text-center py-8">
                <FaWallet className="h-16 w-16 mx-auto mb-4 text-gray-400" />
                <h4 className="text-lg font-semibold text-gray-600 mb-2">Wallet Required</h4>
                <p className="text-gray-500 mb-4">Connect your wallet to register sensors on Sui testnet.</p>
                <button
                  onClick={connectWallet}
                  className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                >
                  Connect Wallet
                </button>
              </div>
            ) : (
              <>
                <div className="max-w-md space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Sensor ID
                    </label>
                    <input
                      type="text"
                      value={sensorId}
                      onChange={(e) => setSensorId(e.target.value)}
                      placeholder="Enter unique sensor ID"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Sensor Type
                    </label>
                    <select
                      value={sensorType}
                      onChange={(e) => setSensorType(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="air_quality">Air Quality</option>
                      <option value="water_quality">Water Quality</option>
                      <option value="temperature">Temperature</option>
                      <option value="humidity">Humidity</option>
                      <option value="wind_speed">Wind Speed</option>
                      <option value="noise_level">Noise Level</option>
                    </select>
                  </div>

                  <button
                    onClick={handleRegisterSensor}
                    disabled={!sensorId.trim() || isTransactionPending}
                    className="w-full px-6 py-3 bg-green-500 text-white rounded-lg hover:bg-green-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center justify-center space-x-2"
                  >
                    {isTransactionPending ? (
                      <>
                        <FaSpinner className="h-4 w-4 animate-spin" />
                        <span>Processing...</span>
                      </>
                    ) : (
                      <>
                        <FaPlus className="h-4 w-4" />
                        <span>Register on Sui Testnet</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="mt-8 p-4 bg-blue-50/50 border border-blue-200/50 rounded-lg">
                  <h4 className="font-semibold text-blue-800 mb-2">Registration Info</h4>
                  <ul className="text-sm text-blue-700 space-y-1">
                    <li>• Each sensor becomes a unique NFT on Sui testnet</li>
                    <li>• You become the owner and can transfer ownership</li>
                    <li>• Initial trust score is set to 50</li>
                    <li>• Sensor status starts as active</li>
                    <li>• Transaction will be recorded on the blockchain</li>
                  </ul>
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === 'transfer' && (
          <div className="space-y-6">
            <h3 className="text-2xl font-bold text-gray-800 mb-6">Transfer Sensor Ownership</h3>
            
            {!isWalletConnected ? (
              <div className="text-center py-8">
                <FaWallet className="h-16 w-16 mx-auto mb-4 text-gray-400" />
                <h4 className="text-lg font-semibold text-gray-600 mb-2">Wallet Required</h4>
                <p className="text-gray-500 mb-4">Connect your wallet to transfer sensors on Sui testnet.</p>
                <button
                  onClick={connectWallet}
                  className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                >
                  Connect Wallet
                </button>
              </div>
            ) : userSensors.length === 0 ? (
              <div className="text-center py-8">
                <FaDatabase className="h-16 w-16 mx-auto mb-4 text-gray-400" />
                <h4 className="text-lg font-semibold text-gray-600 mb-2">No Sensors to Transfer</h4>
                <p className="text-gray-500 mb-4">You need to register sensors first before you can transfer them.</p>
                <button
                  onClick={() => setActiveTab('register')}
                  className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                >
                  Register Sensors
                </button>
              </div>
            ) : (
              <>
                <div className="max-w-md space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Select Sensor
                    </label>
                    <select
                      value={selectedSensor?.id || ''}
                      onChange={(e) => {
                        const sensor = userSensors.find(s => s.id === e.target.value);
                        setSelectedSensor(sensor || null);
                      }}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="">Choose a sensor...</option>
                      {userSensors.map((sensor) => (
                        <option key={sensor.id} value={sensor.id}>
                          {sensor.sensorType} - {sensor.sensorId}
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedSensor && (
                    <div className="p-4 bg-indigo-50/50 border border-indigo-200/50 rounded-lg">
                      <h4 className="font-semibold text-indigo-800 mb-2">Selected Sensor</h4>
                      <div className="text-sm text-indigo-700 space-y-1">
                        <div>Type: {selectedSensor.sensorType}</div>
                        <div>ID: {selectedSensor.sensorId}</div>
                        <div>Trust Score: {selectedSensor.trustScore}/100</div>
                        <div>Object ID: {selectedSensor.id.slice(0, 8)}...</div>
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Recipient Address
                    </label>
                    <input
                      type="text"
                      value={transferAddress}
                      onChange={(e) => setTransferAddress(e.target.value)}
                      placeholder="Enter Sui address (0x...)"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <button
                    onClick={handleTransferSensor}
                    disabled={!selectedSensor || !transferAddress.trim() || isTransactionPending}
                    className="w-full px-6 py-3 bg-orange-500 text-white rounded-lg hover:bg-orange-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center justify-center space-x-2"
                  >
                    {isTransactionPending ? (
                      <>
                        <FaSpinner className="h-4 w-4 animate-spin" />
                        <span>Processing...</span>
                      </>
                    ) : (
                      <>
                        <FaExchangeAlt className="h-4 w-4" />
                        <span>Transfer on Sui Testnet</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="mt-8 p-4 bg-orange-50/50 border border-orange-200/50 rounded-lg">
                  <h4 className="font-semibold text-orange-800 mb-2">Transfer Info</h4>
                  <ul className="text-sm text-orange-700 space-y-1">
                    <li>• Only the current owner can transfer the sensor</li>
                    <li>• Transfer is irreversible once confirmed on blockchain</li>
                    <li>• The recipient becomes the new owner</li>
                    <li>• Trust score and status remain unchanged</li>
                    <li>• Transaction will be recorded on Sui testnet</li>
                  </ul>
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === 'trust' && (
          <div className="space-y-6">
            <h3 className="text-2xl font-bold text-gray-800 mb-6">Manage Trust Scores</h3>
            
            {!isWalletConnected ? (
              <div className="text-center py-8">
                <FaWallet className="h-16 w-16 mx-auto mb-4 text-gray-400" />
                <h4 className="text-lg font-semibold text-gray-600 mb-2">Wallet Required</h4>
                <p className="text-gray-500 mb-4">Connect your wallet to manage trust scores on Sui testnet.</p>
                <button
                  onClick={connectWallet}
                  className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                >
                  Connect Wallet
                </button>
              </div>
            ) : userSensors.length === 0 ? (
              <div className="text-center py-8">
                <FaDatabase className="h-16 w-16 mx-auto mb-4 text-gray-400" />
                <h4 className="text-lg font-semibold text-gray-600 mb-2">No Sensors to Manage</h4>
                <p className="text-gray-500 mb-4">You need to register sensors first before you can manage their trust scores.</p>
                <button
                  onClick={() => setActiveTab('register')}
                  className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                >
                  Register Sensors
                </button>
              </div>
            ) : (
              <>
                <div className="max-w-md space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Select Sensor
                    </label>
                    <select
                      value={selectedSensor?.id || ''}
                      onChange={(e) => {
                        const sensor = userSensors.find(s => s.id === e.target.value);
                        setSelectedSensor(sensor || null);
                        if (sensor) setNewTrustScore(sensor.trustScore);
                      }}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="">Choose a sensor...</option>
                      {userSensors.map((sensor) => (
                        <option key={sensor.id} value={sensor.id}>
                          {sensor.sensorType} - {sensor.sensorId} (Score: {sensor.trustScore})
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedSensor && (
                    <div className="p-4 bg-purple-50/50 border border-purple-200/50 rounded-lg">
                      <h4 className="font-semibold text-purple-800 mb-2">Current Trust Score</h4>
                      <div className="text-2xl font-bold text-purple-600 mb-2">{selectedSensor.trustScore}/100</div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-purple-500 h-2 rounded-full transition-all duration-300"
                          style={{ width: `${selectedSensor.trustScore}%` }}
                        ></div>
                      </div>
                      <div className="text-sm text-purple-600 mt-2">
                        Object ID: {selectedSensor.id.slice(0, 8)}...
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      New Trust Score: {newTrustScore}
                    </label>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={newTrustScore}
                      onChange={(e) => setNewTrustScore(Number(e.target.value))}
                      className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                    />
                    <div className="flex justify-between text-xs text-gray-500 mt-1">
                      <span>0 (Low)</span>
                      <span>50 (Medium)</span>
                      <span>100 (High)</span>
                    </div>
                  </div>

                  <button
                    onClick={handleUpdateTrustScore}
                    disabled={!selectedSensor || newTrustScore === selectedSensor.trustScore || isTransactionPending}
                    className="w-full px-6 py-3 bg-purple-500 text-white rounded-lg hover:bg-purple-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center justify-center space-x-2"
                  >
                    {isTransactionPending ? (
                      <>
                        <FaSpinner className="h-4 w-4 animate-spin" />
                        <span>Processing...</span>
                      </>
                    ) : (
                      <>
                        <FaStar className="h-4 w-4" />
                        <span>Update on Sui Testnet</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="mt-8 p-4 bg-purple-50/50 border border-purple-200/50 rounded-lg">
                  <h4 className="font-semibold text-purple-800 mb-2">Trust Score Info</h4>
                  <ul className="text-sm text-purple-700 space-y-1">
                    <li>• Trust scores range from 0 to 100</li>
                    <li>• Higher scores indicate more reliable sensors</li>
                    <li>• Scores can be updated by authorized parties</li>
                    <li>• Affects data credibility and rewards</li>
                    <li>• Changes are recorded on Sui testnet</li>
                  </ul>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default BlockchainManagement; 
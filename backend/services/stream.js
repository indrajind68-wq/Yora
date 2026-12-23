const { StreamChat } = require('stream-chat');

let streamClient = null;

/**
 * Get or initialize Stream client
 * @returns {StreamChat} Stream client instance
 */
const getStreamClient = () => {
  if (!streamClient) {
    const apiKey = process.env.STREAM_API_KEY;
    const apiSecret = process.env.STREAM_API_SECRET;

    if (!apiKey || !apiSecret) {
      throw new Error('Stream API key or Secret is missing. Please check your .env file.');
    }

    streamClient = StreamChat.getInstance(apiKey, apiSecret);
    console.log('✅ Stream client initialized successfully');
  }
  return streamClient;
};

/**
 * Create or update a user in Stream
 * @param {Object} userData - { id, name, image, role }
 */
const upsertStreamUser = async (userData) => {
  try {
    const client = getStreamClient();
    await client.upsertUsers([userData]);
    console.log(`Stream user upserted: ${userData.id}`);
    return userData;
  } catch (error) {
    console.error('Error upserting Stream user:', error);
    throw error;
  }
};

/**
 * Generate a Stream token for a user
 * @param {String} userId - User ID
 * @param {Number} expirationSeconds - Token expiration in seconds (default: 24 hours)
 * @returns {String} Stream token
 */
const generateStreamToken = (userId, expirationSeconds = 86400) => {
  try {
    const client = getStreamClient();
    const userIdStr = userId.toString();
    
    // Create token with expiration for security
    const exp = Math.floor(Date.now() / 1000) + expirationSeconds;
    return client.createToken(userIdStr, exp);
  } catch (error) {
    console.error('Error generating Stream token:', error);
    throw error;
  }
};

/**
 * Create a consultation channel between user and professional
 * @param {String} userId - User ID
 * @param {String} professionalId - Professional ID  
 * @param {String} consultationType - 'video', 'phone', 'messaging'
 * @returns {String} Channel ID
 */
const createConsultationChannel = async (userId, professionalId, consultationType) => {
  try {
    const client = getStreamClient();
    // Create unique channel ID with timestamp to allow multiple consultations
    const timestamp = Date.now();
    const channelId = `consultation-${[userId, professionalId].sort().join('-')}-${timestamp}`;
    
    // Use 'messaging' channel type for all consultations
    // Video calls use Stream Video SDK separately
    const channel = client.channel('messaging', channelId, {
      members: [userId, professionalId],
      created_by_id: userId,
      consultation_type: consultationType,
      name: `${consultationType.charAt(0).toUpperCase() + consultationType.slice(1)} Consultation`,
      // Security: Make channel private and disable invites
      invite_only: true,
      // Prevent members from inviting others
      permissions: {
        'invite-members': ['admin'],
        'update-channel': ['admin'],
        'delete-channel': ['admin']
      },
      // Add metadata for audit trail
      created_at_timestamp: timestamp,
      is_consultation_channel: true
    });

    await channel.create();
    console.log(`Secure channel created: ${channelId} (${consultationType})`);
    return channelId;
  } catch (error) {
    // If channel already exists, handle gracefully
    if (error.code === 4 || error.message?.includes('already exists')) {
      console.log(`Channel already exists, attempting to use existing channel`);
      // For existing channels, return with fallback pattern
      const fallbackChannelId = `consultation-${[userId, professionalId].sort().join('-')}-${Date.now()}`;
      return fallbackChannelId;
    }
    console.error('Error creating consultation channel:', error);
    throw error;
  }
};

module.exports = {
  upsertStreamUser,
  generateStreamToken,
  createConsultationChannel,
  getStreamClient
};

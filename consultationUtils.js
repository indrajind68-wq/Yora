const User = require("../models/User");
const Transaction = require("../models/Transaction");
const Professional = require("../models/Professional");

/**
 * Deduct amount from user wallet for consultation
 * @param {string} userId - ID of the user
 * @param {string} professionalId - ID of the professional
 * @param {number} amount - Amount to deduct
 * @param {string} consultationId - ID of the consultation session
 * @returns {Promise<Object>} Updated user wallet balance
 */
const deductFromWallet = async (userId, professionalId, amount, consultationId) => {
  try {
    const user = await User.findById(userId);
    if (!user) throw new Error("User not found");

    if (user.wallet.balance < amount) {
      throw new Error("Insufficient balance");
    }

    // Deduct from user
    user.wallet.balance -= amount;
    await user.save();

    // Add to professional earnings
    const professional = await Professional.findById(professionalId);
    if (professional) {
      professional.earnings.total += amount;
      professional.earnings.pending += amount;
      await professional.save();
    }

    // Create transaction record
    await Transaction.create({
      user: userId,
      professional: professionalId,
      type: "booking", // Using "booking" as a proxy for consultation debit
      amount: amount,
      balanceAfter: user.wallet.balance,
      status: "success",
      description: `Consultation charge for session ${consultationId}`,
      metadata: {
        consultationId,
        deductionType: "per_minute"
      }
    });

    return {
      success: true,
      balance: user.wallet.balance
    };
  } catch (error) {
    console.error("Wallet deduction error:", error);
    throw error;
  }
};

module.exports = {
  deductFromWallet
};

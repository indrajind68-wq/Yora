const transactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    type: {
      type: String,
      enum: ["RECHARGE", "CONSULTATION_DEBIT"],
      required: true,
    },
    amount: Number,
    balanceAfter: Number,
    referenceId: String, // razorpay_payment_id / stripe_payment_id
    status: { type: String, enum: ["SUCCESS", "FAILED", "PENDING"] },
  },
  { timestamps: true },
);

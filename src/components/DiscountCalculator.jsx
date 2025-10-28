export const calculateReferralDiscount = (successfulReferrals, monthlyPrice) => {
  if (successfulReferrals >= 16) {
    return {
      tier: 'free_month',
      discount: monthlyPrice,
      percentage: 100,
      label: 'Free Month'
    };
  } else if (successfulReferrals >= 6) {
    return {
      tier: '50_percent',
      discount: monthlyPrice * 0.5,
      percentage: 50,
      label: '50% Off'
    };
  } else if (successfulReferrals >= 1) {
    return {
      tier: '25_percent',
      discount: monthlyPrice * 0.25,
      percentage: 25,
      label: '25% Off'
    };
  }
  
  return {
    tier: 'none',
    discount: 0,
    percentage: 0,
    label: 'No Discount'
  };
};

export const getDiscountedPrice = (monthlyPrice, successfulReferrals) => {
  const discount = calculateReferralDiscount(successfulReferrals, monthlyPrice);
  return Math.max(0, monthlyPrice - discount.discount);
};
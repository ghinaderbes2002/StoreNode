export function generateOTP(length = 6) {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export function otpExpiration(minutes = 5) {
  return new Date(Date.now() + minutes * 60 * 1000);
}

class InviteCodeService {
  generateInviteCode(): string {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    
    // Generate 3 characters for department prefix
    let prefix = "";
    for (let i = 0; i < 3; i++) {
      prefix += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    
    // Generate 4 characters for middle section
    let middle = "";
    for (let i = 0; i < 4; i++) {
      middle += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    
    // Generate 4 characters for suffix
    let suffix = "";
    for (let i = 0; i < 4; i++) {
      suffix += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    
    return `${prefix}-${middle}-${suffix}`;
  }

  validateInviteCodeFormat(code: string): boolean {
    const pattern = /^[A-Z0-9]{3}-[A-Z0-9]{4}-[A-Z0-9]{4}$/;
    return pattern.test(code);
  }

  formatInviteCode(input: string): string {
    // Remove any non-alphanumeric characters and convert to uppercase
    const cleaned = input.replace(/[^A-Z0-9]/g, "").toUpperCase();
    
    if (cleaned.length <= 3) {
      return cleaned;
    } else if (cleaned.length <= 7) {
      return `${cleaned.slice(0, 3)}-${cleaned.slice(3)}`;
    } else {
      return `${cleaned.slice(0, 3)}-${cleaned.slice(3, 7)}-${cleaned.slice(7, 11)}`;
    }
  }

  generateUniqueInviteCode(existingCodes: string[]): string {
    let code: string;
    do {
      code = this.generateInviteCode();
    } while (existingCodes.includes(code));
    
    return code;
  }
}

export const inviteCodeService = new InviteCodeService();

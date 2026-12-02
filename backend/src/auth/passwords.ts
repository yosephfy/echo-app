import { RULES } from '../common/rules';

// A small seed of very common long passwords. Anything shorter than the
// minimum length is already refused, so only entries of 10+ characters matter.
const COMMON = new Set(
  `1234567890 12345678910 123456789012 1234567890123 0123456789 0987654321 1111111111 0000000000
   password123 password1234 password12345 passw0rd123 password!23 mypassword1 mypassword123
   qwertyuiop qwertyuiop1 qwerty12345 qwerty123456 qwertyuiopasdfghjkl asdfghjkl1 asdfghjklqwerty
   1qaz2wsx3edc 1q2w3e4r5t 1q2w3e4r5t6y q1w2e3r4t5 zxcvbnm123 zxcvbnm1234 iloveyou123 iloveyou12
   iloveyou1234 letmein1234 letmein12345 welcome123 welcome1234 welcome12345 administrator
   admin123456 admin1234567 abcdefghij abcdefg1234 abc1234567 abcd123456 abcd1234567 football123
   baseball123 basketball1 superman123 batman12345 princess123 sunshine123 starwars123 pokemon123
   dragon12345 monkey12345 shadow12345 master12345 michael1234 jennifer123 jordan12345 charlie123
   trustno1234 whatever123 freedom123 password!!! changeme123 changeme1234 default1234 temp123456
   test123456 testtest123 guest123456 hello12345 hello123456 helloworld1 helloworld12 internet123
   computer123 computer1234 killer12345 hunter12345 secret12345 secret123456 passwordpassword
   iloveyou2 myspace123 ncc1701d123 qazwsxedc123 qazwsx123456 zaq12wsxcde3 1234qwer1234 qwer123456
   qwer1234qwer 123qwe123qwe 123456abcdef abcdef123456 a123456789 a1234567890 aa123456789
   aaaaaaaaaa bbbbbbbbbb 1234554321 9876543210 0123456789a 11223344556 112233445566 123123123123
   123123123 321321321321 987654321 987654321a 147258369 1472583690 159753456852 741852963 7894561230`
    .split(/\s+/)
    .filter(Boolean),
);

export type PasswordProblem = 'TOO_SHORT' | 'TOO_COMMON' | 'SAME_AS_EMAIL';

export function passwordProblem(
  password: string,
  email: string,
): PasswordProblem | null {
  if ([...password].length < RULES.password.min) return 'TOO_SHORT';
  const lower = password.toLowerCase();
  if (lower === email.trim().toLowerCase()) return 'SAME_AS_EMAIL';
  if (COMMON.has(lower)) return 'TOO_COMMON';
  if (/^(.)\1+$/.test(password)) return 'TOO_COMMON';
  return null;
}

export const PASSWORD_MESSAGES: Record<PasswordProblem, string> = {
  TOO_SHORT: `Use at least ${RULES.password.min} characters.`,
  TOO_COMMON: 'That password is too common. Try a longer phrase of your own.',
  SAME_AS_EMAIL: "Your password can't be the same as your email.",
};

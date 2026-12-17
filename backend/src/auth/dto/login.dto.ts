import { Transform } from 'class-transformer';
import { MinLength } from 'class-validator';
import { normaliseUsername } from './register.dto.js';

// Login only checks that both fields are present. Applying the register rules
// here would add nothing: a username that breaks them simply doesn't exist,
// and gets the same 401 as any other unknown username.
export class LoginDto {
  @Transform(normaliseUsername)
  @MinLength(1, { message: 'Username is required' })
  username: string;

  @MinLength(1, { message: 'Password is required' })
  password: string;
}

import { UserResponseDto } from '../../users/dto/user-response.dto.js';

/** What register and login return. */
export class AuthResponseDto {
  accessToken: string;
  user: UserResponseDto;
}

import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC = 'isPublic';

/** Routes are authenticated by default. Mark the exceptions explicitly. */
export const Public = () => SetMetadata(IS_PUBLIC, true);

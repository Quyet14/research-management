import { ArgumentMetadata, BadRequestException, PipeTransform } from '@nestjs/common';
import { ZodSchema } from 'zod';

export class ZodPipe<T> implements PipeTransform {
  constructor(private readonly schema: ZodSchema<T>) {}
  transform(value: unknown, _meta: ArgumentMetadata): T {
    const r = this.schema.safeParse(value);
    if (r.success) return r.data;
    throw new BadRequestException({
      error_code: 'VALIDATION_FAILED',
      message: 'Dữ liệu không hợp lệ',
      field_errors: r.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
    });
  }
}

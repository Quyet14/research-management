import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query, Req, Res } from '@nestjs/common';
import { Request, Response } from 'express';
import { CurrentUser, Public, RequirePermission } from '../../common/decorators';
import { AuthUser } from '../../common/auth.types';
import { ZodPipe } from '../../common/zod.pipe';
import { TrainingService } from './training.service';
import {
  AssignClassDto, AttendanceDto, ClassActionDto, CreateClassDto, CreateProgramDto,
  CreateSessionDto, EnrollDto, EnrollmentActionDto, EvaluationDto, CreateOutboundPlanDto,
  OutboundPlanActionDto, CreateNomineeDto, UpdateNomineeDto, TrainingCertificateActionDto,
  CreateOutboundRequestDto, OutboundRequestActionDto, TrainingDocumentCreateDto, TrainingDocumentActionDto,
} from './training.dto';

@Controller('training')
export class TrainingController {
  constructor(private readonly training: TrainingService) {}

  @Get('outbound/plans')
  outboundPlans(@CurrentUser() user: AuthUser) { return this.training.listOutboundPlans(user); }

  @Post('outbound/plans')
  @RequirePermission('training.outbound.manage')
  createOutboundPlan(@CurrentUser() user: AuthUser, @Body(new ZodPipe(CreateOutboundPlanDto)) dto: CreateOutboundPlanDto, @Req() req: Request) {
    return this.training.createOutboundPlan(user, dto, req.ip);
  }

  @Post('outbound/plans/:id/actions')
  outboundPlanAction(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(OutboundPlanActionDto)) dto: OutboundPlanActionDto, @Req() req: Request) {
    return this.training.outboundPlanAction(user, id, dto, req.ip);
  }

  @Post('outbound/plans/:id/nominees')
  @RequirePermission('training.outbound.manage')
  addOutboundNominee(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(CreateNomineeDto)) dto: CreateNomineeDto, @Req() req: Request) {
    return this.training.addOutboundNominee(user, id, dto, req.ip);
  }

  @Post('outbound/nominees/:id/actions')
  updateOutboundNominee(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(UpdateNomineeDto)) dto: UpdateNomineeDto, @Req() req: Request) {
    return this.training.updateOutboundNominee(user, id, dto, req.ip);
  }

  @Get('outbound/requests')
  outboundRequests(@CurrentUser() user: AuthUser) { return this.training.listOutboundRequests(user); }

  @Post('outbound/requests')
  createOutboundRequest(@CurrentUser() user: AuthUser, @Body(new ZodPipe(CreateOutboundRequestDto)) dto: CreateOutboundRequestDto, @Req() req: Request) {
    return this.training.createOutboundRequest(user, dto, req.ip);
  }

  @Post('outbound/requests/:id/actions')
  outboundRequestAction(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(OutboundRequestActionDto)) dto: OutboundRequestActionDto, @Req() req: Request) {
    return this.training.outboundRequestAction(user, id, dto, req.ip);
  }

  @Get('documents')
  trainingDocuments(@CurrentUser() user: AuthUser) { return this.training.listTrainingDocuments(user); }

  @Post('documents')
  createTrainingDocument(@CurrentUser() user: AuthUser, @Body(new ZodPipe(TrainingDocumentCreateDto)) dto: TrainingDocumentCreateDto, @Req() req: Request) {
    return this.training.createTrainingDocument(user, dto, req.ip);
  }

  @Post('documents/:id/actions')
  trainingDocumentAction(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(TrainingDocumentActionDto)) dto: TrainingDocumentActionDto, @Req() req: Request) {
    return this.training.trainingDocumentAction(user, id, dto, req.ip);
  }

  @Get('programs')
  programs(@CurrentUser() user: AuthUser) { return this.training.listPrograms(user); }

  @Post('programs')
  @RequirePermission('training.program.manage')
  createProgram(@CurrentUser() user: AuthUser, @Body(new ZodPipe(CreateProgramDto)) dto: CreateProgramDto, @Req() req: Request) {
    return this.training.createProgram(user, dto, req.ip);
  }

  @Get('programs/:id')
  program(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) { return this.training.program(user, id); }

  @Post('programs/:id/publish')
  @RequirePermission('training.program.manage')
  publishProgram(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Req() req: Request) { return this.training.publishProgram(user, id, req.ip); }

  @Post('programs/:id/classes')
  @RequirePermission('training.class.manage')
  createClass(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(CreateClassDto)) dto: CreateClassDto, @Req() req: Request) {
    return this.training.createClass(user, id, dto, req.ip);
  }

  @Post('classes/:id/open')
  @RequirePermission('training.class.manage')
  openClass(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Req() req: Request) { return this.training.openClass(user, id, req.ip); }

  @Post('classes/:id/actions')
  @RequirePermission('training.class.manage')
  classAction(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(ClassActionDto)) dto: ClassActionDto, @Req() req: Request) {
    return this.training.classAction(user, id, dto.action, dto.expectedVersion, req.ip);
  }

  @Post('enrollments')
  enroll(@CurrentUser() user: AuthUser, @Body(new ZodPipe(EnrollDto)) dto: EnrollDto, @Req() req: Request) { return this.training.enroll(user, dto, req.ip); }

  @Get('my/enrollments')
  myEnrollments(@CurrentUser() user: AuthUser) { return this.training.myEnrollments(user); }

  @Get('programs/:id/enrollments')
  @RequirePermission('training.enrollment.review')
  enrollments(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) { return this.training.listEnrollments(user, id); }

  @Post('enrollments/:id/receive')
  @HttpCode(200)
  @RequirePermission('training.enrollment.review')
  receiveEnrollment(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Req() req: Request) { return this.training.receiveEnrollment(user, id, req.ip); }

  @Post('enrollments/:id/actions')
  @HttpCode(200)
  actionEnrollment(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(EnrollmentActionDto)) dto: EnrollmentActionDto, @Req() req: Request) {
    return this.training.actionEnrollment(user, id, dto, req.ip);
  }

  @Post('enrollments/:id/assign-class')
  @RequirePermission('training.enrollment.review')
  assignClass(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(AssignClassDto)) dto: AssignClassDto, @Req() req: Request) {
    return this.training.assignClass(user, id, dto.classId, dto.expectedVersion, req.ip);
  }

  @Post('classes/:id/sessions')
  @RequirePermission('training.class.manage')
  createSession(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(CreateSessionDto)) dto: CreateSessionDto, @Req() req: Request) {
    return this.training.createSession(user, id, dto, req.ip);
  }

  @Get('classes/:id/sessions')
  sessions(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) { return this.training.sessions(user, id); }

  @Get('classes/:id/roster')
  @RequirePermission('training.attendance.manage')
  roster(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) { return this.training.classRoster(user, id); }

  @Post('sessions/:id/attendance')
  @RequirePermission('training.attendance.manage')
  attendance(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(AttendanceDto)) dto: AttendanceDto, @Req() req: Request) {
    return this.training.markAttendance(user, id, dto, req.ip);
  }

  @Post('enrollments/:id/evaluation')
  @RequirePermission('training.evaluation.manage')
  evaluate(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(EvaluationDto)) dto: EvaluationDto, @Req() req: Request) {
    return this.training.evaluate(user, id, dto, req.ip);
  }

  @Post('enrollments/:id/certificate')
  @RequirePermission('training.certificate.issue')
  issueCertificate(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Req() req: Request) { return this.training.issueCertificate(user, id, req.ip); }

  @Post('certificates/:id/actions')
  @HttpCode(200)
  certificateAction(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodPipe(TrainingCertificateActionDto)) dto: TrainingCertificateActionDto, @Req() req: Request) {
    return this.training.certificateAction(user, id, dto, req.ip);
  }

  @Get('my/certificates')
  myCertificates(@CurrentUser() user: AuthUser) { return this.training.myCertificates(user); }

  @Post('certificates/:id/read')
  @HttpCode(200)
  markCertificateRead(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.training.markCertificateRead(user, id);
  }

  @Get('certificates/:id/download')
  async downloadCertificate(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Req() req: Request, @Res() res: Response) {
    const { bytes, filename } = await this.training.downloadMyCertificate(user, id, req.ip);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Content-Length', String(bytes.length));
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-store');
    res.end(bytes);
  }

  @Public()
  @Get('certificates/:serialNo/verify')
  verifyCertificate(@Param('serialNo') serialNo: string, @Query('token') token: string) { return this.training.verifyCertificate(serialNo, token); }

  @Post('documents/:id/read')
  markTrainingDocumentRead(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.training.markTrainingDocumentRead(user, id);
  }

  @Get('documents/:id/download')
  async downloadTrainingDocument(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Req() req: Request, @Res() res: Response) {
    const { bytes, filename } = await this.training.downloadTrainingDocument(user, id, req.ip);
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.end(bytes);
  }
}

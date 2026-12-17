import { Body, Controller, Delete, ForbiddenException, Get, Headers, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query, Req, Res, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Request, Response } from 'express';
import { CurrentUser, RequirePermission } from '../../common/decorators';
import { AuthUser } from '../../common/auth.types';
import { ZodPipe } from '../../common/zod.pipe';
import { ProjectsService } from './projects.service';
import { ProjectFilesService, ProjectUploadedFile } from './project-files.service';
import { ActionDto, AddMemberDto, CreateProjectDto, ExpectedVersionDto, ListQuery, ProgressReportDto, UpdateProjectDto } from './projects.dto';
import { env } from '../../config/env';
import { readableFilename } from './filename';
import { BudgetDto, ReconcileDto } from './budget';
import { ApplicationReportDto } from './projects.dto';
import { ChangeDecisionDto, ChangeEthicsDto, ProjectChangeDto } from './projects.dto';
import { AcceptanceReviewDto, AcceptanceSubmissionDto, EthicsDto, ResearchProposalDto } from './projects.dto';

@Controller('projects')
export class ProjectsController {
  constructor(private readonly svc: ProjectsService, private readonly files: ProjectFilesService) {}

  @Get()
  list(@CurrentUser() u: AuthUser, @Query(new ZodPipe(ListQuery)) q: ListQuery) {
    return this.svc.list(u, q);
  }

  @Post()
  @RequirePermission('project.create')
  create(@CurrentUser() u: AuthUser, @Body(new ZodPipe(CreateProjectDto)) dto: CreateProjectDto, @Req() req: Request) {
    return this.svc.create(u, dto, req.ip);
  }

  @Get(':id')
  get(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.svc.get(u, id);
  }

  @Get(':id/proposals')
  proposals(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.svc.proposals(u, id);
  }

  @Get(':id/applications')
  applications(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.svc.applications(u, id);
  }

  @Get(':id/changes')
  changes(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.svc.changes(u, id);
  }

  @Get(':id/budgets')
  budgets(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.svc.budgets(u, id);
  }

  @Post(':id/budgets')
  saveBudget(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(BudgetDto)) dto: BudgetDto) {
    return this.svc.saveBudget(u, id, dto);
  }

  @Post(':id/budgets/:versionId/reconcile')
  reconcileBudget(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Param('versionId', ParseUUIDPipe) versionId: string, @Body(new ZodPipe(ReconcileDto)) dto: ReconcileDto) {
    return this.svc.reconcileBudget(u, id, versionId, dto);
  }

  @Post(':id/changes')
  proposeChange(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(ProjectChangeDto)) dto: ProjectChangeDto) {
    return this.svc.proposeChange(u, id, dto);
  }

  @Post(':id/changes/:changeId/decision')
  decideChange(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Param('changeId', ParseUUIDPipe) changeId: string, @Body(new ZodPipe(ChangeDecisionDto)) dto: ChangeDecisionDto) {
    return this.svc.decideChange(u, id, changeId, dto);
  }

  @Post(':id/changes/:changeId/ethics')
  changeEthics(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Param('changeId', ParseUUIDPipe) changeId: string, @Body(new ZodPipe(ChangeEthicsDto)) dto: ChangeEthicsDto) {
    return this.svc.reviewChangeEthics(u, id, changeId, dto);
  }

  @Post(':id/applications')
  reportApplication(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(ApplicationReportDto)) dto: ApplicationReportDto) {
    return this.svc.reportApplication(u, id, dto);
  }

  @Post(':id/applications/:reportId/confirm')
  confirmApplication(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Param('reportId', ParseUUIDPipe) reportId: string) {
    return this.svc.confirmApplication(u, id, reportId);
  }

  @Post(':id/proposals')
  submitProposal(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(ResearchProposalDto)) dto: ResearchProposalDto) {
    return this.svc.submitProposal(u, id, dto);
  }

  @Get(':id/acceptance-submissions')
  acceptanceHistory(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.svc.acceptanceHistory(u, id);
  }

  @Post(':id/acceptance-submissions')
  submitAcceptance(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(AcceptanceSubmissionDto)) dto: AcceptanceSubmissionDto) {
    return this.svc.submitAcceptance(u, id, dto);
  }

  @Post(':id/acceptance-submissions/review')
  reviewAcceptance(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(AcceptanceReviewDto)) dto: AcceptanceReviewDto) {
    return this.svc.reviewAcceptance(u, id, dto);
  }

  @Post(':id/ethics')
  ethics(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(EthicsDto)) dto: EthicsDto, @Req() req: Request) {
    return this.svc.recordEthics(u, id, dto, req.ip);
  }

  @Get(':id/history')
  history(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.svc.history(u, id);
  }

  @Get(':id/submissions')
  submissionHistory(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.svc.submissionHistory(u, id);
  }

  @Post(':id/submissions/receive')
  @HttpCode(200)
  receiveSubmission(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Req() req: Request) {
    return this.svc.receiveSubmission(u, id, req.ip);
  }

  @Get(':id/progress-reports')
  progressReports(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.svc.progressReports(u, id);
  }

  @Post(':id/progress-reports')
  submitProgressReport(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(ProgressReportDto)) dto: ProgressReportDto, @Req() req: Request) {
    return this.svc.submitProgressReport(u, id, dto, req.ip);
  }

  @Get(':id/files')
  async filesList(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    await this.svc.get(u, id);
    return this.files.list(id);
  }

  @Post(':id/files')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: env.FILE_MAX_BYTES, files: 1 } }))
  async uploadFile(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @UploadedFile() file: ProjectUploadedFile | undefined, @Req() req: Request) {
    const project = await this.svc.get(u, id);
    if (!project.isPI || (!project.editable && !['LIST_APPROVED', 'IN_PROGRESS'].includes(project.status))) throw new ForbiddenException({ error_code: 'FILE_UPLOAD_FORBIDDEN', message: 'Hồ sơ không ở giai đoạn cho phép bổ sung tệp' });
    return this.files.upload(id, u, file, req.ip);
  }

  @Delete(':id/files/:fileId')
  async removeFile(
    @CurrentUser() u: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('fileId', ParseUUIDPipe) fileId: string,
    @Body(new ZodPipe(ExpectedVersionDto)) dto: ExpectedVersionDto,
    @Req() req: Request,
  ) {
    const project = await this.svc.get(u, id);
    if (!project.isPI || !project.editable) {
      throw new ForbiddenException({ error_code: 'FILE_REMOVE_FORBIDDEN', message: 'Chỉ chủ nhiệm đề tài được gỡ tệp khi hồ sơ còn chỉnh sửa được' });
    }
    return this.files.remove(id, fileId, u, dto.expectedVersion, req.ip);
  }

  @Get('files/:fileId')
  async downloadFile(@CurrentUser() u: AuthUser, @Param('fileId', ParseUUIDPipe) fileId: string, @Req() req: Request, @Res() res: Response) {
    const metadata = await this.files.findForDownload(fileId);
    await this.svc.authorizeProposalFile(u, metadata.projectId, fileId);
    const { row, bytes } = await this.files.download(metadata, u, req.ip);
    res.setHeader('Content-Type', row.mimeType);
    res.setHeader('Content-Length', String(bytes.length));
    res.setHeader('Content-Disposition', `attachment; filename="download"; filename*=UTF-8''${encodeURIComponent(readableFilename(row.originalName))}`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.end(bytes);
  }

  @Patch(':id')
  update(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(UpdateProjectDto)) dto: UpdateProjectDto, @Req() req: Request) {
    return this.svc.update(u, id, dto, req.ip);
  }

  // Không cho PATCH trực tiếp `status` (SRS): mọi chuyển trạng thái đi qua đây.
  @Post(':id/actions')
  @HttpCode(200)
  act(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(ActionDto)) dto: ActionDto, @Req() req: Request, @Headers('idempotency-key') key?: string) {
    return this.svc.act(u, id, dto, req.ip, key);
  }

  @Post(':id/members')
  addMember(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(AddMemberDto)) dto: AddMemberDto, @Req() req: Request) {
    return this.svc.addMember(u, id, dto, req.ip);
  }

  @Delete(':id/members/:memberId')
  removeMember(
    @CurrentUser() u: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('memberId', ParseUUIDPipe) memberId: string,
    @Body(new ZodPipe(ExpectedVersionDto)) dto: ExpectedVersionDto,
    @Req() req: Request,
  ) {
    return this.svc.removeMember(u, id, memberId, dto.expectedVersion, req.ip);
  }
}

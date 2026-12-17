import { TemplatesController } from './templates.controller';
import { Module } from '@nestjs/common';
import { ProjectsController } from './projects.controller';
import { ProjectsService } from './projects.service';
import { ProjectFilesService } from './project-files.service';
import { ResearchPlansController } from './research-plans.controller';
import { CouncilsController } from './councils.controller';
import { RecognitionController } from './recognition.controller';

@Module({ controllers: [TemplatesController, ProjectsController, ResearchPlansController, CouncilsController, RecognitionController], providers: [ProjectsService, ProjectFilesService], exports: [ProjectFilesService] })
export class ProjectsModule {}

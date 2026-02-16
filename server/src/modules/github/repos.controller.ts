import { Controller, Get, Param } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Repo } from '../../schemas/repo.schema.js';

@ApiTags('Repos')
@Controller('repos')
export class ReposController {
  constructor(@InjectModel(Repo.name) private repoModel: Model<Repo>) {}

  @Get()
  @ApiOperation({ summary: 'List connected repositories' })
  async list() {
    const repos = await this.repoModel.find().sort({ updatedAt: -1 });
    return { success: true, data: repos, message: 'Repos retrieved' };
  }

  @Get(':owner/:repo')
  @ApiOperation({ summary: 'Get repository by owner/name' })
  async getByOwner(@Param('owner') owner: string, @Param('repo') repo: string) {
    const found = await this.repoModel.findOne({ fullName: `${owner}/${repo}` });
    return { success: true, data: found, message: 'Repo retrieved' };
  }
}

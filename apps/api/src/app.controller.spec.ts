import { Test, type TestingModule } from '@nestjs/testing';

import { AppController } from './app.controller';
import { AppService } from './app.service';

async function buildController(): Promise<AppController> {
  const module: TestingModule = await Test.createTestingModule({
    controllers: [AppController],
    providers: [
      {
        provide: AppService,
        useValue: { getHello: jest.fn(() => 'Hello World!') },
      },
    ],
  }).compile();
  return module.get(AppController);
}

describe('AppController', () => {
  let controller: AppController;

  beforeEach(async () => {
    jest.clearAllMocks();
    controller = await buildController();
  });

  it('getHello returns the welcome string', () => {
    expect(controller.getHello()).toBe('Hello World!');
  });
});

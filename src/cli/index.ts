#!/usr/bin/env node

import { Command } from 'commander';
import { connectCommand } from './commands/connect';
import { queryCommand } from './commands/query';  
import { serverCommand } from './commands/server';
import { listConnectionsCommand } from './commands/list';
import { createConfigCommand } from './commands/config';

const program = new Command();

program
  .name('sabisql')
  .description('PostgreSQL-based SQL editor with advanced query management')
  .version('1.0.0-beta.1');

// Register commands
program.addCommand(connectCommand);
program.addCommand(queryCommand);
program.addCommand(serverCommand);
program.addCommand(listConnectionsCommand);
program.addCommand(createConfigCommand());

// Handle unknown commands
program.on('command:*', (operands: string[]) => {
  console.error(`Unknown command: ${operands[0]}`);
  console.log('Use "sabisql --help" for available commands');
  process.exit(1);
});

// Parse command line arguments
program.parse();

// Show help if no command provided
if (!process.argv.slice(2).length) {
  program.outputHelp();
}
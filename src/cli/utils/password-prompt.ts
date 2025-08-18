/**
 * Secure password prompting utility
 * Hides user input for password security
 */

import { createInterface } from 'readline';

export const promptPassword = async (prompt: string): Promise<string> => {
  return new Promise((resolve) => {
    const rl = createInterface({
      input: process.stdin,
      output: process.stdout
    });

    // Display prompt
    process.stdout.write(prompt);

    // Hide input by overriding _writeToOutput
    const stdin = process.stdin;
    stdin.setRawMode(true);

    let password = '';
    
    const onData = (char: Buffer) => {
      const byteArray = [...char];
      
      if (byteArray.length > 0) {
        if (byteArray[0] === 13) { // Enter key
          stdin.setRawMode(false);
          stdin.removeListener('data', onData);
          process.stdout.write('\n');
          rl.close();
          resolve(password);
        } else if (byteArray[0] === 127) { // Backspace
          if (password.length > 0) {
            password = password.slice(0, -1);
            process.stdout.write('\b \b'); // Clear character visually
          }
        } else if (byteArray[0] >= 32) { // Printable characters
          password += String.fromCharCode(byteArray[0]);
          process.stdout.write('*'); // Show asterisk
        }
      }
    };

    stdin.on('data', onData);
  });
};
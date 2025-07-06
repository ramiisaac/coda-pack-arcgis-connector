#!/usr/bin/env python3

import argparse
import os
import re
import shutil
import sys

# Function to handle partial files
def handle_partial_file(file):
    return file.endswith("/Within") or file.endswith("/In")


# Function to sanitize and validate file path
def sanitize_path(raw_path):
    log_debug(f"Sanitizing path: {raw_path}")
    
    # Remove leading ./ or / to ensure relative paths
    clean_path = raw_path.lstrip("./").lstrip("/")

    # Additional sanitization can be added here

    return clean_path


# Function to save the code to the specified file path
def save_code(code_content, file_path, code_block_language):
    global files_processed
    if not file_path or not code_content.strip():
        log_debug("Skipping empty code block")
        return
    
    full_file_path = os.path.join(os.getcwd(), file_path)
    os.makedirs(os.path.dirname(full_file_path), exist_ok=True)
    try:
        with open(full_file_path, 'a', encoding='utf-8') as f:
            f.write(code_content + '\n')
        log_info(f"Saved code to {full_file_path}")
        files_processed += 1
    except IOError as e:
        log_error(f"Failed to write to file: {full_file_path}, error: {e}")


# Function to process a single markdown file
def process_markdown_file(markdown_file_path):
    try:
        with open(markdown_file_path, 'r', encoding='utf-8') as md_file:
            in_code_block = False
            code_block_language = ''
            code_content = ''
            file_path = ''

            for line in md_file:
                if line.strip().startswith("```"):
                    if not in_code_block:
                        in_code_block = True
                        code_block_language = line.strip()[3:]
                        if code_block_language.startswith('json') or code_block_language.startswith('typescript') or code_block_language.startswith('javascript') or code_block_language.startswith('python'):
                            # Next lines might contain file path
                            # Assuming the first line inside code block is the file path
                            file_path = ''
                            code_content = ''
                    else:
                        if code_block_language:
                            save_code(code_content, file_path, code_block_language)
                        in_code_block = False
                        code_block_language = ''
                        file_path = ''
                        code_content = ''
                elif in_code_block:
                    if not file_path:
                        # Attempt to extract file path from comment or first line
                        file_path_match = re.match(r'//\s*File:\s*`([^`]+)`', line) or re.match(r'#\s*File:\s*`([^`]+)`', line)
                        if file_path_match:
                            file_path = sanitize_path(file_path_match.group(1))
                        else:
                            # If no explicit file path, assume default or skip
                            file_path = 'src/default.ts'
                    else:
                        code_content += line
    except IOError as e:
        log_error(f"Failed to read markdown file: {markdown_file_path}, error: {e}")


# Function to traverse the directory and process all markdown files
def traverse_and_process(file_path_input):
    if os.path.isfile(file_path_input):
        process_markdown_file(file_path_input)
    else:
        for root, dirs, files in os.walk(file_path_input):
            for file in files:
                if file.endswith(".md"):
                    process_markdown_file(os.path.join(root, file))


def log_debug(message):
    print(f"DEBUG: {message}")


def log_info(message):
    print(f"INFO: {message}")


def log_error(message):
    print(f"ERROR: {message}", file=sys.stderr)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description='Parse markdown files and extract code snippets.')
    parser.add_argument('input_path', type=str, help='Path to the markdown file or directory.')
    args = parser.parse_args()

    INPUT_FILE = args.input_path
    files_processed = 0

    traverse_and_process(INPUT_FILE)

    log_info(f"Total files processed: {files_processed}")
    sys.exit(0) 
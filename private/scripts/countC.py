import sys
import os

def count_c_in_file(filepath):
    with open(filepath, 'r') as f:
        return f.read().count('C')

if __name__ == "__main__":
    path = sys.argv[1] 
    total_count = 0

    if os.path.isdir(path):
        for filename in os.listdir(path):
            file_path = os.path.join(path, filename)
            if os.path.isfile(file_path):
                total_count += count_c_in_file(file_path)
    elif os.path.isfile(path):
        total_count = count_c_in_file(path)
    else:
        print("Path does not exist", file=sys.stderr)
        sys.exit(1)

    print(total_count)

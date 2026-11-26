import sys

def check_jsx(filename):
    with open(filename, 'r') as f:
        content = f.read()
    
    stack = []
    import re
    
    # Simple regex to find tags. This is NOT perfect for JSX but can help.
    # We look for <tag and </tag>
    # We skip self-closing tags <tag />
    
    # Also handle { expressions }
    
    tags = re.findall(r'<([a-zA-Z0-9]+)(?:[^>]*[^/])?>|</([a-zA-Z0-9]+)>', content)
    
    for open_tag, close_tag in tags:
        if open_tag:
            # Skip common components that might be self-closing but regex didn't catch
            if open_tag in ['input', 'br', 'hr', 'img']:
                continue
            stack.append(open_tag)
        else:
            if not stack:
                print(f"Unexpected closing tag: {close_tag}")
                return
            last_open = stack.pop()
            if last_open != close_tag:
                print(f"Mismatched tag: open={last_open}, close={close_tag}")
                # return

    if stack:
        print(f"Unclosed tags: {stack}")

if __name__ == "__main__":
    check_jsx(sys.argv[1])

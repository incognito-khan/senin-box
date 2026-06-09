import os

files = [
    'src/components/ui/share-dialog.jsx',
    'src/components/ui/org-file-share-dialog.jsx',
    'src/components/ui/org-folder-share-dialog.jsx',
    'src/components/ui/family-file-share-dialog.jsx',
    'src/components/ui/family-folder-share-dialog.jsx',
    'src/components/ui/share-folder-dialog.jsx'
]

for f in files:
    try:
        content = open(f, 'r', encoding='utf-8').read()
        original_content = content
        
        # 1. State hook replacement
        content = content.replace(
            '  const [sharePassword, setSharePassword] = useState("");\n  const [passwordHint, setPasswordHint] = useState("");\n  const [showPasswordSettings, setShowPasswordSettings] = useState(false);',
            '  const [sharePassword, setSharePassword] = useState("");\n  const [passwordHint, setPasswordHint] = useState("");\n  const [hasExistingPassword, setHasExistingPassword] = useState(false);\n  const [isPasswordModified, setIsPasswordModified] = useState(false);\n  const [showPasswordSettings, setShowPasswordSettings] = useState(false);'
        )

        # 2. loadShareInfo block replacement (For file shares)
        content = content.replace(
            'setComment(result.share.comment);\n      } else {\n        setShareInfo(null);',
            'setComment(result.share.comment);\n        setPasswordHint(result.share.password_hint || "");\n        setHasExistingPassword(result.share.has_password || false);\n        setSharePassword("");\n        setIsPasswordModified(false);\n      } else {\n        setShareInfo(null);'
        )
        
        # 3. Handle else block reset in loadShareInfo
        content = content.replace(
            'setComment("");\n      }\n\n      // Also load',
            'setComment("");\n        setPasswordHint("");\n        setHasExistingPassword(false);\n        setSharePassword("");\n        setIsPasswordModified(false);\n      }\n\n      // Also load'
        )
        
        # 4. handleShare payload replacement
        content = content.replace(
            '        comment,\n        sharePassword,\n        passwordHint,',
            '        comment,\n        isPasswordModified ? sharePassword : undefined,\n        passwordHint,'
        )
        
        # 5. handleUpdateShareType payload replacement
        content = content.replace(
            '          newType,\n          sharePassword,\n          passwordHint,',
            '          newType,\n          isPasswordModified ? sharePassword : undefined,\n          passwordHint,'
        )
        
        # 6. Password input onChange replacement
        content = content.replace(
            'onChange={(e) => setSharePassword(e.target.value)}',
            'onChange={(e) => {\n                    setSharePassword(e.target.value);\n                    setIsPasswordModified(true);\n                  }}'
        )
        
        # 7. Update UI to show 'Active' based on hasExistingPassword
        content = content.replace(
            'className={sharePassword ? "text-blue-500" : ""}',
            'className={hasExistingPassword || sharePassword ? "text-blue-500" : ""}'
        )
        
        content = content.replace(
            '<span>Password Protection {sharePassword && "(Active)"}</span>',
            '<span>Password Protection {(hasExistingPassword || sharePassword) && "(Active)"}</span>'
        )

        if content != original_content:
            open(f, 'w', encoding='utf-8').write(content)
            print(f'Successfully patched {f}')
        else:
            print(f'No changes made to {f} (maybe already patched or patterns did not match)')
            
    except Exception as e:
        print(f'Failed to patch {f}: {e}')

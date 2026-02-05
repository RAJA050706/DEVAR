$git = "C:\Program Files\Git\cmd\git.exe"
& $git config user.email "user@example.com"
& $git config user.name "User"
& $git init
& $git add .
& $git commit -m "Initial commit"
& $git branch -M main
& $git remote add origin https://github.com/RAJA050706/DEVAR.git
& $git push -u origin main

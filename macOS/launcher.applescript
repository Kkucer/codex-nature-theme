on run
  set resourceDir to POSIX path of (path to resource "launch.mjs")
  try
    set nodeBin to do shell script "PATH=/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin; command -v node || { echo '请安装 Node.js 22 或更高版本。' >&2; exit 1; }"
    set cmd to quoted form of nodeBin & " " & quoted form of resourceDir
    set resultCode to do shell script cmd
    if resultCode is "enabled" then
      activate
      set choice to button returned of (display dialog "已启用「花间」自然主题。" buttons {"关闭主题", "打开 ChatGPT"} default button "打开 ChatGPT" with title "花间")
      if choice is "关闭主题" then
        do shell script cmd & " remove"
      else
        do shell script cmd & " focus"
      end if
    end if
  on error reason number n
    if n is not -128 then
      activate
      display dialog reason buttons {"好"} default button 1 with title "花间" with icon caution
    end if
  end try
end run

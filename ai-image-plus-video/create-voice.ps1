Add-Type -AssemblyName System.Speech
$lines = @('成长绘本','提取主角','保存角色','角色组图','编辑画面','记录成长')
for ($i = 0; $i -lt $lines.Count; $i++) {
  $speaker = New-Object System.Speech.Synthesis.SpeechSynthesizer
  $speaker.SelectVoice('Microsoft Huihui Desktop')
  $speaker.Rate = -1
  $speaker.SetOutputToWaveFile((Join-Path (Get-Location) ("public/voice" + $i + ".wav")))
  $speaker.Speak($lines[$i])
  $speaker.Dispose()
}

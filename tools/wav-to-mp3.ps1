# Turns every WAV in one folder into an MP3 in another, with the encoder that comes with Windows.
param([Parameter(Mandatory)][string]$From,[Parameter(Mandatory)][string]$To,[int]$Kbps=128)
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null=[Windows.Media.Transcoding.MediaTranscoder,Windows.Media.Transcoding,ContentType=WindowsRuntime]
$null=[Windows.Media.MediaProperties.MediaEncodingProfile,Windows.Media.MediaProperties,ContentType=WindowsRuntime]
$null=[Windows.Storage.StorageFile,Windows.Storage,ContentType=WindowsRuntime]
$ext=[System.WindowsRuntimeSystemExtensions].GetMethods()
$op=($ext|Where-Object{$_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'})[0]
$ap=($ext|Where-Object{$_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncActionWithProgress`1'})[0]
function Wait-Op($o,[type]$t){$k=$op.MakeGenericMethod($t).Invoke($null,@($o));$k.Wait();$k.Result}
New-Item -ItemType Directory -Force $To|Out-Null
$folder=Wait-Op ([Windows.Storage.StorageFolder]::GetFolderFromPathAsync((Resolve-Path $To).Path)) ([Windows.Storage.StorageFolder])
foreach($w in Get-ChildItem $From -Filter *.wav){
 $src=Wait-Op ([Windows.Storage.StorageFile]::GetFileFromPathAsync($w.FullName)) ([Windows.Storage.StorageFile])
 $dst=Wait-Op ($folder.CreateFileAsync($w.BaseName+'.mp3',[Windows.Storage.CreationCollisionOption]::ReplaceExisting)) ([Windows.Storage.StorageFile])
 $prof=[Windows.Media.MediaProperties.MediaEncodingProfile]::CreateMp3([Windows.Media.MediaProperties.AudioEncodingQuality]::High);$prof.Audio.Bitrate=[uint32]($Kbps*1000)
 $prep=Wait-Op ((New-Object Windows.Media.Transcoding.MediaTranscoder).PrepareFileTranscodeAsync($src,$dst,$prof)) ([Windows.Media.Transcoding.PrepareTranscodeResult])
 if(-not $prep.CanTranscode){throw "$($w.Name): $($prep.FailureReason)"}
 $ap.MakeGenericMethod([double]).Invoke($null,@($prep.TranscodeAsync())).Wait()
 "$($w.BaseName).mp3 $([math]::Round((Get-Item (Join-Path $To ($w.BaseName+'.mp3'))).Length/1KB)) KB"
}

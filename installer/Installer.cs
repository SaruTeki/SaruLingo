using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Windows.Interop;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Web.Script.Serialization;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Markup;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using System.Windows.Shapes;
using System.Xml;

[assembly: AssemblyTitle("SaruLingo Installer")]
[assembly: AssemblyProduct("SaruLingo")]
[assembly: AssemblyCompany("SaruTeki_")]
[assembly: AssemblyDescription("SaruLingo installer. Creator: 282203638540009482")]
[assembly: AssemblyVersion("__VERSION__.0")]

internal sealed class Installer
{
    [DllImport("user32.dll", EntryPoint="GetWindowLongW")] static extern int GetWindowStyle(IntPtr window,int index);
    const string ExpectedHash = "__CMD_SHA256__";
    readonly Window window;
    readonly Dictionary<string,string[]> words;
    readonly string[] codes = { "fr", "en", "de", "es", "pt-BR" };
    readonly string[] flags = { "FR", "EN", "DE", "ES", "BR" };
    readonly string[] names = { "Discord", "DiscordCanary", "DiscordPTB" };
    readonly bool[] installed = new bool[3];
    Queue<KeyValuePair<string,string>> answers;
    Process process;
    bool running, review, finished;
    int locale;
    string session, backendLogs;

    T Get<T>(string name) where T:class { return window.FindName(name) as T; }
    string Text(string key) { return words.ContainsKey(key) ? words[key][locale] : key; }
    void Label(string name,string key) { Get<TextBlock>(name).Text=Text(key); }
    static Brush Color(string value) { return (Brush)new BrushConverter().ConvertFromString(value); }
    static string Resource(string name) { using(var stream=Assembly.GetExecutingAssembly().GetManifestResourceStream(name)) { if(stream==null)throw new Exception("Missing resource: "+name);using(var reader=new StreamReader(stream,Encoding.UTF8,true))return reader.ReadToEnd(); } }
    static byte[] ResourceBytes(string name) { using(var stream=Assembly.GetExecutingAssembly().GetManifestResourceStream(name)) { if(stream==null)throw new Exception("Missing resource: "+name);using(var memory=new MemoryStream()){stream.CopyTo(memory);return memory.ToArray();} } }
    static string Hash(byte[] bytes) { using(var sha=SHA256.Create())return BitConverter.ToString(sha.ComputeHash(bytes)).Replace("-","").ToLowerInvariant(); }

    Installer(int language)
    {
        locale=language;
        words=new JavaScriptSerializer().Deserialize<Dictionary<string,string[]>>(Resource("Gui.json"));
        if(words.Values.Any(row=>row.Length!=5))throw new Exception("Invalid translations");
        using(var reader=XmlReader.Create(new StringReader(Resource("Gui.xaml"))))window=(Window)XamlReader.Load(reader);
        window.Width=Math.Min(1080,SystemParameters.WorkArea.Width-36);
        window.Height=Math.Min(810,SystemParameters.WorkArea.Height-36);
        using(var icon=new MemoryStream(ResourceBytes("Brand.ico")))window.Icon=BitmapFrame.Create(icon,BitmapCreateOptions.None,BitmapCacheOption.OnLoad);
        Get<Image>("BrandImage").Source=window.Icon;
        Get<TextBlock>("VersionBadge").Text=Assembly.GetExecutingAssembly().GetName().Version.ToString(3);
        window.MinWidth=Math.Min(800,window.Width);window.MinHeight=Math.Min(650,window.Height);
        Get<Button>("Close").Click+=(s,e)=>window.Close();
        Get<Button>("Minimize").Click+=(s,e)=>window.WindowState=WindowState.Minimized;
        Get<Border>("Header").MouseLeftButtonDown+=(s,e)=>{if(e.OriginalSource is TextBlock || e.OriginalSource is Border)try{window.DragMove();}catch(InvalidOperationException){}};
        Get<Button>("Primary").Click+=(s,e)=>Primary();
        Get<Button>("Secondary").Click+=(s,e)=>{if(finished){OpenLogs();return;}if(review){review=false;RefreshPanels();return;}window.Close();};
        Get<Button>("Reply").Click+=(s,e)=>Reply();
        Get<TextBox>("Answer").KeyDown+=(s,e)=>{if(e.Key==Key.Enter){Reply();e.Handled=true;}};
        Get<RadioButton>("Equicord").Checked+=(s,e)=>RefreshText();
        Get<RadioButton>("Vencord").Checked+=(s,e)=>RefreshText();
        Get<ComboBox>("Client").SelectionChanged+=(s,e)=>RefreshClient();
        for(int i=0;i<5;i++){int index=i;var button=Get<Button>(flags[i]);button.Content=Flag(i);button.ToolTip=new[]{"Français","English","Deutsch","Español","Português (Brasil)"}[i];System.Windows.Automation.AutomationProperties.SetName(button,(string)button.ToolTip);button.Click+=(s,e)=>{if(!running){locale=index;RefreshText();}};}
        var root=Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
        for(int i=0;i<3;i++){string name=names[i],folder=System.IO.Path.Combine(root,name);installed[i]=Directory.Exists(folder)&&Directory.EnumerateDirectories(folder,"app-*").Any(path=>File.Exists(System.IO.Path.Combine(path,name+".exe")));}
        Get<ComboBox>("Client").SelectedIndex=Array.FindIndex(installed,value=>value);
        window.Closing+=(s,e)=>{if(running){e.Cancel=true;Get<TextBlock>("Status").Text=Text("working");}};
        RefreshText();RefreshPanels();
    }
    string Mod { get {return Get<RadioButton>("Vencord").IsChecked==true?"Vencord":"Equicord";} }
    string ActionChoice { get {return Get<RadioButton>("Install").IsChecked==true?"1":Get<RadioButton>("Repair").IsChecked==true?"3":Get<RadioButton>("Uninstall").IsChecked==true?"4":Get<RadioButton>("Restore").IsChecked==true?"5":"2";} }
    string ActionText { get {return Text(ActionChoice=="1"?"install":ActionChoice=="3"?"repair":ActionChoice=="4"?"uninstall":ActionChoice=="5"?"restore":"update").Replace("{mod}",Mod);} }
    void RefreshText()
    {
        string[,] labels={{"Tagline","tagline"},{"Creator","creator"},{"ConfigTitle","title"},{"ConfigHint","hint"},{"ModLabel","mod"},{"ClientLabel","client"},{"ActionLabel","action"},{"UpdateLabel","update"},{"UpdateHint","updateHint"},{"InstallHint","installHint"},{"RepairLabel","repair"},{"RepairHint","repairHint"},{"UninstallLabel","uninstall"},{"UninstallHint","uninstallHint"},{"RestoreLabel","restore"},{"RestoreHint","restoreHint"},{"BackupHint","backup"},{"ReviewTitle","review"},{"ReviewHint","reviewHint"},{"ReviewBackup","backup"},{"LogTitle","log"}};
        for(int i=0;i<labels.GetLength(0);i++)Label(labels[i,0],labels[i,1]);
        Get<TextBlock>("InstallLabel").Text=Text("install").Replace("{mod}",Mod);
        Get<TextBlock>("Step1Text").Text="1   "+Text("configuration");Get<TextBlock>("Step2Text").Text="2   "+Text("installation");Get<TextBlock>("Step3Text").Text="3   "+Text("done");
        Get<Button>("Reply").Content=Text("reply");
        for(int i=0;i<5;i++){Get<Button>(flags[i]).BorderBrush=Color(i==locale?"#ED4BEA":"#4C485E");Get<Button>(flags[i]).Background=Color(i==locale?"#422145":"#252432");}
        int selected=Get<ComboBox>("Client").SelectedIndex;
        if(selected<0){selected=Array.FindIndex(installed,value=>value);if(selected<0)selected=0;}
        Get<ComboBox>("Client").Items.Clear();for(int i=0;i<3;i++)Get<ComboBox>("Client").Items.Add(names[i]+"  ·  "+Text(installed[i]?"detected":"absent"));
        Get<ComboBox>("Client").SelectedIndex=selected;
        System.Windows.Automation.AutomationProperties.SetName(Get<ComboBox>("Client"),Text("client"));
        if(review)UpdateSummary();
        RefreshClient();if(!running&&!finished){Get<TextBlock>("Status").Text=Text("ready");Get<TextBlock>("FooterHint").Text=Text("footer");Get<Button>("Primary").Content=review?Text("start"):Text("continue");Get<Button>("Secondary").Content=review?Text("back"):Text("close");}
    }
    void RefreshClient()
    {
        int selected=Get<ComboBox>("Client").SelectedIndex;bool valid=selected>=0&&installed[selected];
        Get<TextBlock>("ClientState").Text=Text(valid?"detected":"absent");Get<TextBlock>("ClientState").Foreground=Color(valid?"#68DFA8":"#E6A787");
        if(!running&&!finished)Get<Button>("Primary").IsEnabled=valid;
    }
    void RefreshPanels()
    {
        Get<StackPanel>("ConfigPanel").Visibility=!review&&!running&&!finished?Visibility.Visible:Visibility.Collapsed;
        Get<StackPanel>("ReviewPanel").Visibility=review&&!running&&!finished?Visibility.Visible:Visibility.Collapsed;
        Get<StackPanel>("ProgressPanel").Visibility=running||finished?Visibility.Visible:Visibility.Collapsed;
        Get<Border>("Step1").Background=Color(!running&&!finished?"#382040":"#17151F");Get<Border>("Step2").Background=Color(running?"#382040":"#17151F");Get<Border>("Step3").Background=Color(finished?"#382040":"#17151F");
        RefreshText();
    }
    void Primary()
    {
        if(finished){window.Close();return;}if(running)return;
        int client=Get<ComboBox>("Client").SelectedIndex;if(client<0||!installed[client])return;
        if(!review){review=true;RefreshPanels();return;}
        Start(client);
    }
    void UpdateSummary()
    {
        int client=Get<ComboBox>("Client").SelectedIndex;if(client<0)return;
        Get<TextBlock>("Summary").Text=Text("mod")+" : "+Mod+"\n"+Text("client")+" : "+names[client]+"\n"+Text("action")+" : "+ActionText+"\n"+Text("language")+" : "+new[]{"Français","English","Deutsch","Español","Português (Brasil)"}[locale];
    }
    void Start(int client)
    {
        try
        {
            var bytes=ResourceBytes("Engine.cmd");if(Hash(bytes)!=ExpectedHash)throw new Exception("Installer integrity check failed");
            string content=Encoding.ASCII.GetString(bytes);var match=Regex.Match(content,@"(?ms)^# SARU-PS-BEGIN\r?\n(.*?)^# SARU-PAYLOAD-BEGIN\r?$");if(!match.Success)throw new Exception("Installer engine is incomplete");
            session=System.IO.Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"SaruTranslate","gui-sessions",Guid.NewGuid().ToString("N"));Directory.CreateDirectory(session);
            string engine=System.IO.Path.Combine(session,"engine.ps1"),package=System.IO.Path.Combine(session,"package.cmd");File.WriteAllBytes(package,bytes);File.WriteAllText(engine,match.Groups[1].Value,Encoding.UTF8);
            var executable=System.IO.Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.System),"WindowsPowerShell","v1.0","powershell.exe");
            var info=new ProcessStartInfo(executable,"-NoLogo -NoProfile -STA -ExecutionPolicy Bypass -File \""+engine+"\""){UseShellExecute=false,CreateNoWindow=true,RedirectStandardInput=true,RedirectStandardOutput=true,RedirectStandardError=true,StandardOutputEncoding=Encoding.UTF8,StandardErrorEncoding=Encoding.UTF8,WorkingDirectory=session};
            foreach(string key in new[]{"SARUTRANSLATE_SOURCE","SARUTRANSLATE_SELF","SARULINGO_GUI","SARUTRANSLATE_NO_PAUSE","SARULINGO_LANGUAGE"})info.EnvironmentVariables.Remove(key);
            info.EnvironmentVariables["SARUTRANSLATE_SELF"]=package;info.EnvironmentVariables["SARULINGO_GUI"]="1";info.EnvironmentVariables["SARUTRANSLATE_NO_PAUSE"]="1";info.EnvironmentVariables["SARULINGO_LANGUAGE"]=codes[locale];
            answers=SetupAnswers(Mod=="Vencord"?"2":"1",ActionChoice,(client+1).ToString());
            process=new Process{StartInfo=info,EnableRaisingEvents=true};
            process.OutputDataReceived+=(s,e)=>{if(e.Data!=null)window.Dispatcher.BeginInvoke(new Action(()=>Output(e.Data)));};
            process.ErrorDataReceived+=(s,e)=>{if(e.Data!=null)window.Dispatcher.BeginInvoke(new Action(()=>Append(e.Data)));};
            process.Exited+=(s,e)=>ThreadPool.QueueUserWorkItem(_=>{process.WaitForExit();int code=process.ExitCode;window.Dispatcher.BeginInvoke(new Action(()=>Finish(code)));});
            running=true;review=false;Get<TextBlock>("ProgressTitle").Text=Text("working");Get<TextBlock>("Stage").Text=Text("preparing");Get<TextBlock>("Status").Text=Text("working");Get<TextBlock>("FooterHint").Text=Text("keepOpen");Get<Button>("Primary").IsEnabled=false;Get<Button>("Secondary").IsEnabled=false;Get<Button>("Close").IsEnabled=false;
            foreach(string flag in flags)Get<Button>(flag).IsEnabled=false;Get<ProgressBar>("Progress").IsIndeterminate=true;
            RefreshPanels();process.Start();process.BeginOutputReadLine();process.BeginErrorReadLine();
        }
        catch(Exception ex){if(running){Finish(1);}else{running=false;finished=true;RefreshPanels();Get<TextBlock>("ProgressTitle").Text=Text("failed");Get<TextBlock>("Status").Text=Text("failed");Get<Button>("Primary").Content=Text("close");Get<Button>("Secondary").Content=Text("logs");}Append(ex.Message);}
    }
    static Queue<KeyValuePair<string,string>> SetupAnswers(string mod,string action,string client)
    {
        return new Queue<KeyValuePair<string,string>>(new[]{new KeyValuePair<string,string>("mod",mod),new KeyValuePair<string,string>("action",action),new KeyValuePair<string,string>("client",client),new KeyValuePair<string,string>("confirm","1")});
    }
    void Output(string line)
    {
        const string marker="@@SARU_PROMPT@@";
        if(line.StartsWith(marker,StringComparison.Ordinal))
        {
            Dictionary<string,string> prompt;
            try{prompt=new JavaScriptSerializer().Deserialize<Dictionary<string,string>>(Encoding.UTF8.GetString(Convert.FromBase64String(line.Substring(marker.Length))));if(!prompt.ContainsKey("type")||!prompt.ContainsKey("prompt"))throw new Exception();}catch{Append(line);return;}
            string question=prompt["prompt"];
            if(answers.Count>0 && answers.Peek().Key==prompt["type"]){process.StandardInput.WriteLine(answers.Dequeue().Value);process.StandardInput.Flush();return;}
            answers.Clear();
            Get<TextBlock>("Question").Text=question;Get<Border>("QuestionPanel").Visibility=Visibility.Visible;Get<TextBox>("Answer").Text="";Get<TextBox>("Answer").Focus();Get<TextBlock>("Status").Text=Text("waiting");Get<ProgressBar>("Progress").IsIndeterminate=false;return;
        }
        var stage=Regex.Match(line,@"\[([1-6])/6\]\s*(.*)");if(stage.Success){Get<TextBlock>("Stage").Text=stage.Groups[1].Value+" / 6  ·  "+stage.Groups[2].Value;}
        var folder=Regex.Match(line,@"[A-Za-z]:\\[^\r\n]*?\\SaruTranslate\\installations\\\d{8}-\d{6}-[a-f0-9]{8}",RegexOptions.IgnoreCase);
        if(folder.Success){string candidate=System.IO.Path.GetFullPath(folder.Value);string allowed=System.IO.Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"SaruTranslate","installations")+System.IO.Path.DirectorySeparatorChar;if(candidate.StartsWith(allowed,StringComparison.OrdinalIgnoreCase)&&Directory.Exists(candidate))backendLogs=candidate;}
        Append(line);
    }
    void Reply()
    {
        if(!running||Get<Border>("QuestionPanel").Visibility!=Visibility.Visible)return;
        string reply=Get<TextBox>("Answer").Text;
        try{process.StandardInput.WriteLine(reply);process.StandardInput.Flush();Get<Border>("QuestionPanel").Visibility=Visibility.Collapsed;Get<TextBlock>("Status").Text=Text("working");Get<ProgressBar>("Progress").IsIndeterminate=true;}catch(Exception ex){Append(ex.Message);}
    }
    void Append(string line)
    {
        if(!String.IsNullOrEmpty(session))try{File.AppendAllText(System.IO.Path.Combine(session,"interface.log"),line+Environment.NewLine,Encoding.UTF8);}catch(IOException){}
        var log=Get<TextBox>("Log");if(log.Text.Length>60000)log.Text=log.Text.Substring(log.Text.Length-30000);log.AppendText(line+Environment.NewLine);log.ScrollToEnd();
    }
    void Finish(int code)
    {
        running=false;finished=true;Get<ProgressBar>("Progress").IsIndeterminate=false;Get<ProgressBar>("Progress").Value=code==0?100:0;
        Get<Border>("QuestionPanel").Visibility=Visibility.Collapsed;RefreshPanels();
        Get<TextBlock>("ProgressTitle").Text=Text(code==0?"done":"failed");Get<TextBlock>("Status").Text=Text(code==0?"done":"failed");Get<TextBlock>("Stage").Text=Text(code==0?"doneHint":"failedHint");Get<TextBlock>("FooterHint").Text=Text("savedLogs");
        Get<Button>("Primary").IsEnabled=true;Get<Button>("Primary").Content=Text("close");Get<Button>("Secondary").IsEnabled=true;Get<Button>("Secondary").Content=Text("logs");Get<Button>("Close").IsEnabled=true;
    }
    void OpenLogs(){string folder=!String.IsNullOrEmpty(backendLogs)?backendLogs:session;if(!String.IsNullOrEmpty(folder)&&Directory.Exists(folder))Process.Start(new ProcessStartInfo("explorer.exe","\""+folder+"\""){UseShellExecute=true});}
    static Canvas Flag(int index)
    {
        var canvas=new Canvas{Width=26,Height=18,ClipToBounds=true};
        Action<double,double,double,double,string> rect=(x,y,w,h,color)=>{var r=new Rectangle{Width=w,Height=h,Fill=Color(color)};Canvas.SetLeft(r,x);Canvas.SetTop(r,y);canvas.Children.Add(r);};
        if(index==0){rect(0,0,9,18,"#2346AE");rect(9,0,8,18,"#FFFFFF");rect(17,0,9,18,"#E53950");}
        if(index==1){rect(0,0,26,18,"#183670");var p=new System.Windows.Shapes.Path{Data=Geometry.Parse("M0,0 L26,18 M26,0 L0,18"),Stroke=Brushes.White,StrokeThickness=4};canvas.Children.Add(p);rect(10,0,6,18,"#FFFFFF");rect(0,6,26,6,"#FFFFFF");rect(11,0,4,18,"#DF334E");rect(0,7,26,4,"#DF334E");}
        if(index==2){rect(0,0,26,6,"#151515");rect(0,6,26,6,"#D82C3D");rect(0,12,26,6,"#F1C342");}
        if(index==3){rect(0,0,26,18,"#D82C3D");rect(0,4,26,10,"#F5C841");rect(7,7,3,5,"#BA3448");}
        if(index==4){rect(0,0,26,18,"#169651");var diamond=new Polygon{Points=new PointCollection(new[]{new Point(13,2),new Point(24,9),new Point(13,16),new Point(2,9)}),Fill=Color("#F8D747")};canvas.Children.Add(diamond);var circle=new Ellipse{Width=10,Height=10,Fill=Color("#24429A")};Canvas.SetLeft(circle,8);Canvas.SetTop(circle,4);canvas.Children.Add(circle);rect(9,8,8,1,"#FFFFFF");}
        return canvas;
    }
    void SelfTest(string report)
    {
        var handle=new WindowInteropHelper(window).EnsureHandle();
        if(!window.AllowsTransparency || window.ResizeMode!=ResizeMode.NoResize || (GetWindowStyle(handle,-16)&0x00C40000)!=0 || (GetWindowStyle(handle,-16)&0x10000000)!=0)throw new Exception("Unexpected native window frame");
        string folder=System.IO.Path.Combine(System.IO.Path.GetDirectoryName(System.IO.Path.GetFullPath(report)),"gui-protocol-"+Guid.NewGuid().ToString("N"));Directory.CreateDirectory(folder);
        var payload=Encoding.ASCII.GetString(ResourceBytes("Engine.cmd"));
        var match=Regex.Match(payload,@"(?ms)^# SARU-PS-BEGIN\r?\n(.*?)^# SARU-PAYLOAD-BEGIN\r?$");
        if(!match.Success || !match.Groups[1].Value.Contains("@@SARU_PROMPT@@"))throw new Exception("Missing GUI engine protocol");
        File.WriteAllText(System.IO.Path.Combine(folder,"engine.ps1"),match.Groups[1].Value,Encoding.UTF8);
        string test=System.IO.Path.Combine(folder,"test.ps1");
        File.WriteAllText(test,". (Join-Path $PSScriptRoot 'engine.ps1') -LibraryOnly\r\n$prompts=@('Modification utilisee (1 ou 2)','Action (1, 2, 3, 4 ou 5)','Version Discord (1, 2 ou 3)','Continuer (1 ou 2)','fixture');$values=@('2','2','1','1','2');for($i=0;$i -lt 5;$i++){$reply=Read-Host $prompts[$i];if($reply -ne $values[$i]){exit 9}};Write-Host 'fixture-complete';exit 7",Encoding.UTF8);
        installed[0]=true;Get<ComboBox>("Client").SelectedIndex=0;Get<RadioButton>("Vencord").IsChecked=true;
        Get<RadioButton>("Uninstall").IsChecked=true;if(ActionChoice!="4")throw new Exception("Uninstall action mismatch");
        Get<RadioButton>("Restore").IsChecked=true;if(ActionChoice!="5")throw new Exception("Restore action mismatch");
        Get<RadioButton>("Update").IsChecked=true;if(ActionChoice!="2")throw new Exception("Update action mismatch");
        RefreshText();if(!Get<Button>("Primary").IsEnabled)throw new Exception("Installed client must enable Continue");
        Primary();if(!review || process!=null)throw new Exception("Review must precede engine start");review=false;
        var info=new ProcessStartInfo(System.IO.Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.System),"WindowsPowerShell","v1.0","powershell.exe"),"-NoLogo -NoProfile -STA -ExecutionPolicy Bypass -File \""+test+"\""){UseShellExecute=false,CreateNoWindow=true,RedirectStandardInput=true,RedirectStandardOutput=true,RedirectStandardError=true,StandardOutputEncoding=Encoding.UTF8};
        info.EnvironmentVariables["SARULINGO_GUI"]="1";info.EnvironmentVariables["SARULINGO_LANGUAGE"]="fr";
        process=new Process{StartInfo=info};answers=SetupAnswers("2","2","1");running=true;process.Start();
        string line;int prompts=0;while((line=process.StandardOutput.ReadLine())!=null){if(line.StartsWith("@@SARU_PROMPT@@"))prompts++;Output(line);if(Get<Border>("QuestionPanel").Visibility==Visibility.Visible){Get<TextBox>("Answer").Text="2";Reply();}}
        process.WaitForExit();if(process.ExitCode!=7||prompts!=5||!Get<TextBox>("Log").Text.Contains("fixture-complete"))throw new Exception("GUI prompt or exit protocol failed: "+process.StandardError.ReadToEnd());
        answers=SetupAnswers("1","2","1");Output("@@SARU_PROMPT@@"+Convert.ToBase64String(Encoding.UTF8.GetBytes("{\"type\":\"client\",\"prompt\":\"retry\"}")));if(answers.Count!=0||Get<Border>("QuestionPanel").Visibility!=Visibility.Visible)throw new Exception("Unexpected prompts must require input");
        Finish(7);if(Get<TextBlock>("ProgressTitle").Text!=Text("failed"))throw new Exception("Failure state mismatch");Finish(0);if(Get<TextBlock>("ProgressTitle").Text!=Text("done"))throw new Exception("Success state mismatch");
        for(int i=0;i<5;i++){locale=i;RefreshText();if(Get<TextBlock>("ConfigTitle").Text!=Text("title"))throw new Exception("Language state mismatch");}
        File.WriteAllText(report,"OK: GUI configuration, review before execution, five languages, native backend prompts, input replies, original exit code, failure and success states. No Discord files changed.");
    }
    void Preview(string file)
    {
        var root=Get<Border>("Root");root.Width=1080;root.Height=810;root.Measure(new Size(1080,810));root.Arrange(new Rect(0,0,1080,810));root.UpdateLayout();
        var bitmap=new RenderTargetBitmap(1080,810,96,96,PixelFormats.Pbgra32);bitmap.Render(root);var png=new PngBitmapEncoder();png.Frames.Add(BitmapFrame.Create(bitmap));using(var stream=File.Create(file))png.Save(stream);
    }
    [STAThread] static int Main(string[] args)
    {
        try
        {
            var app=new Application{ShutdownMode=ShutdownMode.OnExplicitShutdown};
            var bytes=ResourceBytes("Engine.cmd");if(Hash(bytes)!=ExpectedHash || !Encoding.ASCII.GetString(bytes).Contains("@@SARU_PROMPT@@"))throw new Exception("Installer integrity check failed");
            int lang=args.Length>2?Array.IndexOf(new[]{"fr","en","de","es","pt-BR"},args[2]):0;if(lang<0)lang=0;
            var installer=new Installer(lang);
            if(args.Length>1&&args[0]=="--selftest"){installer.SelfTest(args[1]);return 0;}
            if(args.Length>0&&args[0]=="--verify"){if(installer.Get<TextBlock>("VersionBadge").Text!=Assembly.GetExecutingAssembly().GetName().Version.ToString(3))throw new Exception("Version badge mismatch");if(args.Length>1)File.WriteAllText(args[1],"OK: resources, engine integrity, XAML, version badge and five UI languages.");return 0;}
            if(args.Length>1&&args[0]=="--preview"){installer.Preview(args[1]);return 0;}
            app.ShutdownMode=ShutdownMode.OnMainWindowClose;app.Run(installer.window);return 0;
        }
        catch(Exception error){if(args.Length>1)try{File.WriteAllText(args[1],error.ToString());}catch{}if(args.Length==0)MessageBox.Show(error.Message,"SaruLingo",MessageBoxButton.OK,MessageBoxImage.Error);return 1;}
    }
}

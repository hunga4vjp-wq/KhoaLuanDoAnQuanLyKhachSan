param(
    [string]$SourceDocx = "Bao_Cao_Khoa_Luan_QLKS.docx",
    [string]$OutputDocx = "Bao_Cao_Khoa_Luan_QLKS_working.docx"
)

$ErrorActionPreference = 'Stop'

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$workspace = Split-Path -Parent $PSScriptRoot
$sourcePath = Join-Path $workspace $SourceDocx
$outputPath = Join-Path $workspace $OutputDocx
$tempRoot = Join-Path $workspace "artifacts\report_work"
$extractPath = Join-Path $tempRoot "unzipped"

if (Test-Path $tempRoot) {
    Remove-Item -LiteralPath $tempRoot -Recurse -Force
}

New-Item -ItemType Directory -Path $extractPath -Force | Out-Null
Copy-Item -LiteralPath $sourcePath -Destination $outputPath -Force

$zipPath = Join-Path $tempRoot "report.zip"
Copy-Item -LiteralPath $outputPath -Destination $zipPath -Force
[System.IO.Compression.ZipFile]::ExtractToDirectory($zipPath, $extractPath)

$docXmlPath = Join-Path $extractPath "word\document.xml"
$relsPath = Join-Path $extractPath "word\_rels\document.xml.rels"
$mediaPath = Join-Path $extractPath "word\media"

[xml]$doc = Get-Content -LiteralPath $docXmlPath
$nsUri = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
$relNsUri = "http://schemas.openxmlformats.org/package/2006/relationships"
$xmlNs = New-Object System.Xml.XmlNamespaceManager($doc.NameTable)
$xmlNs.AddNamespace("w", $nsUri)

$body = $doc.SelectSingleNode("//w:body", $xmlNs)
$originalChildren = @($body.ChildNodes)
$coverNodes = New-Object System.Collections.Generic.List[System.Xml.XmlNode]
$sectionProps = $null
$seenBodyHeading = $false

foreach ($child in $originalChildren) {
    if ($child.LocalName -eq "sectPr") {
        $sectionProps = $child.CloneNode($true)
        continue
    }

    if ($child.LocalName -ne "p") {
        continue
    }

    $styleNode = $child.SelectSingleNode("w:pPr/w:pStyle", $xmlNs)
    if ($styleNode -ne $null) {
        $styleVal = $styleNode.GetAttribute("val", $nsUri)
        if ($styleVal -match "^Heading[1-6]$") {
            $seenBodyHeading = $true
        }
    }

    if (-not $seenBodyHeading) {
        $coverNodes.Add($child.CloneNode($true)) | Out-Null
    }
}

while ($body.HasChildNodes) {
    $body.RemoveChild($body.FirstChild) | Out-Null
}

foreach ($node in $coverNodes) {
    $body.AppendChild($node) | Out-Null
}

function New-Paragraph {
    param(
        [xml]$Document,
        [string]$Style,
        [string]$Text = "",
        [switch]$PageBreakBefore
    )

    $p = $Document.CreateElement("w", "p", $nsUri)
    $pPr = $Document.CreateElement("w", "pPr", $nsUri)
    $pStyle = $Document.CreateElement("w", "pStyle", $nsUri)
    $pStyle.SetAttribute("val", $nsUri, $Style)
    $pPr.AppendChild($pStyle) | Out-Null

    if ($PageBreakBefore) {
        $pageBreak = $Document.CreateElement("w", "pageBreakBefore", $nsUri)
        $pPr.AppendChild($pageBreak) | Out-Null
    }

    $p.AppendChild($pPr) | Out-Null

    if ($Text -ne "") {
        $r = $Document.CreateElement("w", "r", $nsUri)
        $t = $Document.CreateElement("w", "t", $nsUri)
        if ($Text.StartsWith(" ") -or $Text.EndsWith(" ")) {
            $spaceAttr = $Document.CreateAttribute("xml", "space", "http://www.w3.org/XML/1998/namespace")
            $spaceAttr.Value = "preserve"
            $t.Attributes.Append($spaceAttr) | Out-Null
        }
        $t.InnerText = $Text
        $r.AppendChild($t) | Out-Null
        $p.AppendChild($r) | Out-Null
    }

    return $p
}

function New-FieldParagraph {
    param(
        [xml]$Document,
        [string]$Title,
        [string]$Instruction,
        [string]$TitleStyle = "Heading1",
        [switch]$PageBreakBefore
    )

    $nodes = New-Object System.Collections.ArrayList
    [void]$nodes.Add((New-Paragraph -Document $Document -Style $TitleStyle -Text $Title -PageBreakBefore:$PageBreakBefore))

    $p = $Document.CreateElement("w", "p", $nsUri)

    $r1 = $Document.CreateElement("w", "r", $nsUri)
    $fldBegin = $Document.CreateElement("w", "fldChar", $nsUri)
    $fldBegin.SetAttribute("fldCharType", $nsUri, "begin")
    $r1.AppendChild($fldBegin) | Out-Null
    $p.AppendChild($r1) | Out-Null

    $r2 = $Document.CreateElement("w", "r", $nsUri)
    $instr = $Document.CreateElement("w", "instrText", $nsUri)
    $spaceAttr = $Document.CreateAttribute("xml", "space", "http://www.w3.org/XML/1998/namespace")
    $spaceAttr.Value = "preserve"
    $instr.Attributes.Append($spaceAttr) | Out-Null
    $instr.InnerText = " $Instruction "
    $r2.AppendChild($instr) | Out-Null
    $p.AppendChild($r2) | Out-Null

    $r3 = $Document.CreateElement("w", "r", $nsUri)
    $fldSeparate = $Document.CreateElement("w", "fldChar", $nsUri)
    $fldSeparate.SetAttribute("fldCharType", $nsUri, "separate")
    $r3.AppendChild($fldSeparate) | Out-Null
    $p.AppendChild($r3) | Out-Null

    $r4 = $Document.CreateElement("w", "r", $nsUri)
    $t = $Document.CreateElement("w", "t", $nsUri)
    $t.InnerText = "Cap nhat truong nay trong Word"
    $r4.AppendChild($t) | Out-Null
    $p.AppendChild($r4) | Out-Null

    $r5 = $Document.CreateElement("w", "r", $nsUri)
    $fldEnd = $Document.CreateElement("w", "fldChar", $nsUri)
    $fldEnd.SetAttribute("fldCharType", $nsUri, "end")
    $r5.AppendChild($fldEnd) | Out-Null
    $p.AppendChild($r5) | Out-Null

    [void]$nodes.Add($p)
    return $nodes
}

$outline = @(
    @{ Style = "Heading1"; Text = "LOI CAM ON"; PageBreak = $true },
    @{ Style = "Heading1"; Text = "PHAN MO DAU"; PageBreak = $true },
    @{ Style = "Heading2"; Text = "1. Ly do chon de tai" },
    @{ Style = "Heading2"; Text = "2. Muc tieu nghien cuu" },
    @{ Style = "Heading2"; Text = "3. Pham vi va doi tuong nghien cuu" },
    @{ Style = "Heading2"; Text = "4. Phuong phap thuc hien" },
    @{ Style = "Heading2"; Text = "5. Cau truc bao cao" },
    @{ Style = "Heading1"; Text = "Chuong 1. TONG QUAN DE TAI VA CONG NGHE SU DUNG"; PageBreak = $true },
    @{ Style = "Heading2"; Text = "1.1. Bai toan quan ly khach san" },
    @{ Style = "Heading3"; Text = "1.1.1. Boi canh bai toan" },
    @{ Style = "Heading3"; Text = "1.1.2. Muc tieu cua he thong" },
    @{ Style = "Heading3"; Text = "1.1.3. Yeu cau chuc nang tong quat" },
    @{ Style = "Heading2"; Text = "1.2. Kien truc tong the he thong" },
    @{ Style = "Heading2"; Text = "1.3. Cong nghe su dung" },
    @{ Style = "Heading3"; Text = "1.3.1. .NET 8" },
    @{ Style = "Heading3"; Text = "1.3.2. ASP.NET Core Web API" },
    @{ Style = "Heading3"; Text = "1.3.3. ASP.NET Core MVC" },
    @{ Style = "Heading3"; Text = "1.3.4. Entity Framework Core" },
    @{ Style = "Heading3"; Text = "1.3.5. SQL Server" },
    @{ Style = "Heading3"; Text = "1.3.6. JWT Authentication va SignalR" },
    @{ Style = "Heading2"; Text = "1.4. Tieu ket chuong 1" },
    @{ Style = "Heading1"; Text = "Chuong 2. PHAN TICH, THIET KE VA CAI DAT HE THONG"; PageBreak = $true },
    @{ Style = "Heading2"; Text = "2.1. Phan tich nghiep vu he thong" },
    @{ Style = "Heading3"; Text = "2.1.1. Tac nhan cua he thong" },
    @{ Style = "Heading3"; Text = "2.1.2. Use Case Diagram" },
    @{ Style = "Heading3"; Text = "2.1.3. Dac ta chuc nang" },
    @{ Style = "Heading3"; Text = "2.1.4. Activity Diagram" },
    @{ Style = "Heading3"; Text = "2.1.5. Sequence Diagram" },
    @{ Style = "Heading2"; Text = "2.2. Thiet ke co so du lieu" },
    @{ Style = "Heading3"; Text = "2.2.1. ERD Database" },
    @{ Style = "Heading3"; Text = "2.2.2. Mo ta cac bang du lieu chinh" },
    @{ Style = "Heading2"; Text = "2.3. Cai dat he thong" },
    @{ Style = "Heading3"; Text = "2.3.1. Cau truc solution" },
    @{ Style = "Heading3"; Text = "2.3.2. Cai dat API" },
    @{ Style = "Heading3"; Text = "2.3.3. Cai dat WebApp Admin" },
    @{ Style = "Heading3"; Text = "2.3.4. Cai dat WebApp Client" },
    @{ Style = "Heading3"; Text = "2.3.5. Danh gia ket qua dat duoc" },
    @{ Style = "Heading2"; Text = "2.4. Tieu ket chuong 2" },
    @{ Style = "Heading1"; Text = "KET LUAN VA HUONG PHAT TRIEN"; PageBreak = $true },
    @{ Style = "Heading2"; Text = "1. Ket luan" },
    @{ Style = "Heading2"; Text = "2. Han che" },
    @{ Style = "Heading2"; Text = "3. Huong phat trien" },
    @{ Style = "Heading1"; Text = "TAI LIEU THAM KHAO"; PageBreak = $true }
)

$tocNodes = New-FieldParagraph -Document $doc -Title "MUC LUC" -Instruction 'TOC \o "1-3" \h \z \u' -PageBreakBefore
foreach ($node in $tocNodes) {
    $body.AppendChild($node) | Out-Null
}

$figureNodes = New-FieldParagraph -Document $doc -Title "DANH MUC HINH ANH" -Instruction 'TOC \h \z \c "Hinh"' -PageBreakBefore
foreach ($node in $figureNodes) {
    $body.AppendChild($node) | Out-Null
}

$tableNodes = New-FieldParagraph -Document $doc -Title "DANH MUC BANG" -Instruction 'TOC \h \z \c "Bang"' -PageBreakBefore
foreach ($node in $tableNodes) {
    $body.AppendChild($node) | Out-Null
}

foreach ($item in $outline) {
    $body.AppendChild((New-Paragraph -Document $doc -Style $item.Style -Text $item.Text -PageBreakBefore:([bool]$item.PageBreak))) | Out-Null
}

if ($sectionProps -ne $null) {
    $body.AppendChild($sectionProps) | Out-Null
}

$doc.Save($docXmlPath)

if (Test-Path $relsPath) {
    [xml]$rels = Get-Content -LiteralPath $relsPath
    $relNodes = @($rels.Relationships.Relationship)
    foreach ($rel in $relNodes) {
        if ($rel.Type -like "*/image") {
            $rels.Relationships.RemoveChild($rel) | Out-Null
        }
    }
    $rels.Save($relsPath)
}

if (Test-Path $mediaPath) {
    Get-ChildItem -LiteralPath $mediaPath -File | Remove-Item -Force
}

Remove-Item -LiteralPath $zipPath -Force
if (Test-Path $outputPath) {
    Remove-Item -LiteralPath $outputPath -Force
}
[System.IO.Compression.ZipFile]::CreateFromDirectory($extractPath, $zipPath)
Move-Item -LiteralPath $zipPath -Destination $outputPath -Force

Write-Host "Created working report:" $outputPath

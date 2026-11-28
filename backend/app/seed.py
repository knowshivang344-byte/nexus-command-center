from sqlalchemy.orm import Session
from .models import (
    ActivityLog,
    DailyFocusItem,
    InterviewQuestion,
    LearningPath,
    LearningTopic,
    Note,
    ProfileSettings,
    Project,
    Skill,
    Snippet,
    TimelineEvent,
    User,
)


def seed_initial_data(db: Session) -> None:
    """First-boot seed for the primary owner account if database is completely empty."""
    any_user = db.query(User).first()
    any_profile = db.query(ProfileSettings).first()
    if any_user or any_profile:
        return

    owner = User(
        id="default",
        username="shivang",
        display_name="Shivang",
        password_hash="",
        role="owner",
    )
    db.add(owner)
    db.flush()

    seed_user_workspace(
        db=db,
        user_id=owner.id,
        display_name="Shivang",
        include_starter_template=True,
        include_owner_projects=True,
    )


def seed_user_workspace(
    db: Session,
    user_id: str,
    display_name: str,
    include_starter_template: bool = True,
    include_owner_projects: bool = False,
) -> None:
    profile = ProfileSettings(
        id=user_id,
        user_id=user_id,
        name=display_name,
        tagline="Personal Career, Cybersecurity & Knowledge Hub",
        university="",
        degree="",
        specialization="",
        current_semester="",
        cgpa="",
        career_interests=[],
        bio="Private NEXUS personal command center for career artifacts, projects, certificates, resumes, and technical notes.",
        theme="dark",
        accent_color="indigo",
        sidebar_collapsed=False,
    )
    db.add(profile)

    if include_owner_projects:
        profile.tagline = "Cybersecurity, Digital Forensics & Systems Engineering"
        profile.degree = "B.Tech / Undergraduate"
        profile.specialization = "Cybersecurity & Digital Forensics"
        profile.career_interests = [
            "SOC Analyst",
            "Cybersecurity Analyst",
            "Digital Forensics & Incident Response",
            "Security Engineering",
            "Software Development",
        ]
        initial_projects = [
            Project(
                user_id=user_id,
                name="TRUVA-IR",
                category="Digital Forensics",
                short_description="AI-Powered Digital Forensics and Incident Response Platform.",
                detailed_description="Editable draft workspace for TRUVA-IR — centralizing forensic artifact triage, timeline reconstruction, and incident investigation workflows.",
                problem_statement="Incident responders spend excessive manual effort correlating disk, memory, and log artifacts across disparate tools.",
                proposed_solution="Unified DFIR pipeline combining structured artifact parsing with AI-assisted triage summaries and evidence timelines.",
                architecture="Ingestion Layer -> Artifact Parsers -> Timeline & Correlation Engine -> AI Triage Assistant -> Investigation UI",
                tech_stack=["Python", "FastAPI", "React", "TypeScript", "SQLite"],
                key_features=[
                    "Artifact ingestion and metadata indexing",
                    "Chronological incident timeline",
                    "AI-assisted anomaly triage notes",
                ],
                status="In Progress",
                is_featured=True,
                personal_notes="Initial draft record. Update architecture diagrams, repository URL, and forensic modules as milestones are completed.",
            ),
            Project(
                user_id=user_id,
                name="SentinelEDR",
                category="Cybersecurity",
                short_description="Endpoint Detection and Response using Sysmon and Machine Learning.",
                detailed_description="Editable draft workspace for SentinelEDR — endpoint telemetry collection via Sysmon paired with behavioral anomaly detection.",
                problem_statement="Signature-only endpoint tooling struggles to surface suspicious process trees and living-off-the-land execution chains.",
                proposed_solution="Collect structured Sysmon events, extract process/network features, and score suspicious execution behaviors.",
                architecture="Sysmon Telemetry -> Log Shipper -> Feature Extraction -> ML Anomaly Scorer -> Alert Console",
                tech_stack=["Python", "Sysmon", "Machine Learning", "Windows Event Logs"],
                key_features=[
                    "Sysmon Event ID parsing (1, 3, 7, 11, 22)",
                    "Process tree inspection",
                    "Anomaly scoring pipeline",
                ],
                status="In Progress",
                is_featured=True,
                personal_notes="Initial draft record. Add detection rules, dataset notes, and evaluation metrics here.",
            ),
            Project(
                user_id=user_id,
                name="Wazuh SOC Lab",
                category="SIEM / SOC",
                short_description="SIEM and Security Monitoring.",
                detailed_description="Editable draft workspace for home/lab SIEM deployment using Wazuh manager, agents, custom detection rules, and alert triage.",
                problem_statement="Hands-on SOC workflows require practical experience tuning rules, reducing false positives, and investigating endpoint alerts.",
                proposed_solution="Build a reproducible Wazuh SIEM lab monitoring Linux and Windows endpoints with custom rules and attack simulation telemetry.",
                architecture="Monitored Endpoints (Wazuh Agents) -> Wazuh Manager & Decoders -> Wazuh Indexer -> Alert Dashboards & Playbooks",
                tech_stack=["Wazuh", "Linux", "Sysmon", "SIEM", "YAML/XML Rules"],
                key_features=[
                    "Custom XML decoders and rules",
                    "Endpoint log collection and FIM",
                    "Incident triage playbooks",
                ],
                status="In Progress",
                is_featured=True,
                personal_notes="Initial draft record. Link Wazuh rules notes and lab topology screenshots here.",
            ),
            Project(
                user_id=user_id,
                name="FlorAI",
                category="AI / Machine Learning",
                short_description="Plant-Agnostic Intelligent Plant Disease Detection using Deep Learning.",
                detailed_description="Editable draft workspace for FlorAI — deep learning image classification for cross-species plant disease identification.",
                problem_statement="Many plant disease classifiers are locked to single crop species and fail to generalize across varied leaf conditions.",
                proposed_solution="Train a plant-agnostic deep learning vision model with augmentation and interpretable confidence outputs.",
                architecture="Image Input -> Preprocessing & Augmentation -> CNN / Vision Backbone -> Disease Classifier -> Diagnostic Summary",
                tech_stack=["Python", "PyTorch / TensorFlow", "Deep Learning", "Computer Vision"],
                key_features=[
                    "Leaf image preprocessing pipeline",
                    "Plant-agnostic disease classification",
                    "Confidence and care recommendations",
                ],
                status="Planning",
                is_featured=False,
                personal_notes="Initial draft record. Add dataset details, model architecture, and validation metrics when ready.",
            ),
            Project(
                user_id=user_id,
                name="QuantRisk",
                category="Finance / Analytics",
                short_description="Portfolio Risk Analyzer.",
                detailed_description="Editable draft workspace for QuantRisk — quantitative portfolio risk metrics, volatility analysis, and drawdown visualization.",
                problem_statement="Retail and student quant portfolios lack clear multi-factor risk, VaR, and correlation diagnostics in one place.",
                proposed_solution="Compute Value at Risk (VaR), Sharpe/Sortino ratios, beta exposure, and correlation matrices across holdings.",
                architecture="Market Data Loader -> Returns & Covariance Engine -> Risk Metrics Calculator -> Portfolio Dashboard",
                tech_stack=["Python", "Pandas", "NumPy", "Quantitative Finance"],
                key_features=[
                    "Historical & parametric VaR",
                    "Sharpe, Sortino, and max drawdown tracking",
                    "Asset correlation matrix",
                ],
                status="Planning",
                is_featured=False,
                personal_notes="Initial draft record. Document formulas and backtest assumptions here.",
            ),
            Project(
                user_id=user_id,
                name="AlphaTest",
                category="Finance / Analytics",
                short_description="Trading Strategy Backtesting Engine.",
                detailed_description="Editable draft workspace for AlphaTest — modular strategy backtesting engine with slippage, transaction cost, and equity curve analytics.",
                problem_statement="Naive backtests often suffer from look-ahead bias and ignore realistic execution costs.",
                proposed_solution="Event-driven or vectorized backtesting core enforcing strict bar-by-bar evaluation and performance attribution.",
                architecture="Historical OHLCV Feed -> Strategy Signal Engine -> Execution & Slippage Simulator -> Performance Tear Sheet",
                tech_stack=["Python", "NumPy", "Pandas", "Backtesting"],
                key_features=[
                    "Strict no-lookahead bar evaluation",
                    "Slippage and commission modeling",
                    "Win-rate, CAGR, and drawdown analytics",
                ],
                status="Planning",
                is_featured=False,
                personal_notes="Initial draft record. Add strategy templates and benchmark notes here.",
            ),
        ]
        db.add_all(initial_projects)

    if include_starter_template:
        skills_seed = [
            ("Network Security", "Cybersecurity", 45, "Learning"),
            ("Penetration Testing", "Cybersecurity", 35, "Learning"),
            ("Vulnerability Assessment", "Cybersecurity", 40, "Learning"),
            ("Reconnaissance", "Cybersecurity", 45, "Learning"),
            ("Enumeration", "Cybersecurity", 40, "Learning"),
            ("Incident Response", "Cybersecurity", 45, "Learning"),
            ("Digital Forensics", "Cybersecurity", 45, "Learning"),
            ("SIEM", "Cybersecurity", 40, "Learning"),
            ("SOC Fundamentals", "Cybersecurity", 45, "Learning"),
            ("Python", "Programming", 60, "Practicing"),
            ("Java", "Programming", 55, "Practicing"),
            ("C", "Programming", 45, "Practicing"),
            ("C++", "Programming", 45, "Practicing"),
            ("Data Structures and Algorithms", "Programming", 50, "Learning"),
            ("Nmap", "Tools", 50, "Practicing"),
            ("Wireshark", "Tools", 45, "Learning"),
            ("Burp Suite", "Tools", 40, "Learning"),
            ("Metasploit", "Tools", 30, "Learning"),
            ("Wazuh", "Tools", 40, "Learning"),
            ("Kali Linux", "Tools", 50, "Practicing"),
            ("Volatility", "Tools", 35, "Learning"),
            ("Networking", "Other", 50, "Learning"),
            ("Linux", "Other", 55, "Practicing"),
            ("AWS", "Other", 25, "Not Started"),
            ("Machine Learning", "Other", 45, "Learning"),
            ("Git and GitHub", "Other", 60, "Practicing"),
        ]
        db.add_all(
            [
                Skill(user_id=user_id, name=name, category=cat, proficiency=prof, learning_status=status)
                for name, cat, prof, status in skills_seed
            ]
        )

        paths_seed = [
            ("Cybersecurity Fundamentals", "Cybersecurity", "Core CIA triad, threat landscape, IAM, cryptography basics, and defense-in-depth.", [
                ("CIA Triad, Risk & Threat Modeling", "Not Started"),
                ("Authentication, Authorization & PKI", "Not Started"),
                ("Common Attack Vectors (OWASP Top 10)", "Not Started"),
            ]),
            ("Networking", "Networking", "TCP/IP, OSI model, subnetting, DNS, HTTP/HTTPS, and packet analysis.", [
                ("OSI & TCP/IP Layers", "Not Started"),
                ("Subnetting & Routing Basics", "Not Started"),
                ("Core Protocols: DNS, DHCP, ARP, TLS", "Not Started"),
            ]),
            ("Linux", "Linux", "Filesystem, permissions, systemd, bash scripting, process and log inspection.", [
                ("Permissions, Users & Processes", "Not Started"),
                ("Shell Scripting & Text Processing (grep/awk/sed)", "Not Started"),
                ("System Logs & Service Hardening", "Not Started"),
            ]),
            ("SOC Analyst Preparation", "SIEM / SOC", "Alert triage, log correlation, MITRE ATT&CK mapping, and incident escalation.", [
                ("MITRE ATT&CK Framework Navigation", "Not Started"),
                ("Windows Security & Sysmon Event IDs", "Not Started"),
                ("Phishing & Brute-Force Triage Playbooks", "Not Started"),
            ]),
            ("Digital Forensics", "Digital Forensics", "Disk acquisition, Windows artifacts, registry hives, and memory forensics with Volatility.", [
                ("Evidence Handling & Chain of Custody", "Not Started"),
                ("Windows Prefetch, Amcache & Event Logs", "Not Started"),
                ("Memory Forensics with Volatility 3", "Not Started"),
            ]),
            ("SIEM and Wazuh", "SIEM / SOC", "Agent deployment, custom decoders, rule tuning, and FIM monitoring.", [
                ("Wazuh Manager & Agent Architecture", "Not Started"),
                ("Writing Custom Decoders & XML Rules", "Not Started"),
                ("Sysmon Integration with Wazuh", "Not Started"),
            ]),
            ("Penetration Testing", "Cybersecurity", "Methodology: reconnaissance, enumeration, exploitation, and reporting.", [
                ("Active & Passive Reconnaissance", "Not Started"),
                ("Web App Testing with Burp Suite", "Not Started"),
                ("Privilege Escalation Fundamentals", "Not Started"),
            ]),
            ("Java DSA", "Programming", "Arrays, recursion, trees, graphs, dynamic programming, and interview problem patterns.", [
                ("Arrays, Hashing & Two Pointers", "Not Started"),
                ("Stacks, Queues & Linked Lists", "Not Started"),
                ("Trees, Graphs & Dynamic Programming", "Not Started"),
            ]),
            ("AWS Cloud", "Cloud Computing", "IAM, VPC networking, EC2, S3 security, and CloudTrail logging.", [
                ("AWS IAM & Shared Responsibility Model", "Not Started"),
                ("VPC, Security Groups & S3 Hardening", "Not Started"),
                ("CloudTrail & GuardDuty Basics", "Not Started"),
            ]),
            ("Interview Preparation", "Interview Preparation", "Technical fundamentals, HR storytelling, and project architecture walkthroughs.", [
                ("Self Introduction & Project Deep Dives", "Not Started"),
                ("OS, DBMS & Computer Networks Revision", "Not Started"),
                ("SOC & Cybersecurity Scenario Questions", "Not Started"),
            ]),
        ]
        for title, category, desc, topics in paths_seed:
            path = LearningPath(user_id=user_id, title=title, category=category, description=desc)
            db.add(path)
            db.flush()
            for idx, (topic_title, status) in enumerate(topics):
                db.add(
                    LearningTopic(
                        user_id=user_id,
                        path_id=path.id,
                        title=topic_title,
                        status=status,
                        sort_order=idx,
                    )
                )

        db.add_all(
            [
                Snippet(
                    user_id=user_id,
                    title="Nmap Service & Script Scan",
                    language="bash",
                    category="Nmap",
                    code="nmap -sC -sV -p- --min-rate 1000 -oA scan_full <TARGET_IP>",
                    description="Full TCP port discovery with default NSE scripts and version detection, saving output in all formats.",
                    tags=["nmap", "enumeration", "recon"],
                    is_favorite=True,
                ),
                Snippet(
                    user_id=user_id,
                    title="Linux Find SUID Binaries",
                    language="bash",
                    category="Linux",
                    code="find / -perm -4000 -type f 2>/dev/null",
                    description="Locate binaries with the SUID bit set during Linux privilege auditing.",
                    tags=["linux", "privesc", "audit"],
                ),
            ]
        )

        db.add(
            Note(
                user_id=user_id,
                title="Welcome to Your NEXUS Knowledge Base",
                category="Cybersecurity Notes",
                content=(
                    "## Quick Tips\n\n"
                    "- Use **Ctrl+K** to search across projects, certificates, resumes, notes, and files.\n"
                    "- Use **Ctrl+Shift+N** for Universal Quick Capture.\n"
                    "- Notes autosave automatically as you type.\n"
                ),
                tags=["getting-started"],
                is_pinned=True,
                is_favorite=True,
            )
        )

        db.add(
            InterviewQuestion(
                user_id=user_id,
                question="Explain the difference between symmetric and asymmetric encryption, and how TLS uses both.",
                answer="Asymmetric encryption (e.g., RSA, ECDHE) uses a public/private key pair for key exchange and authentication. Symmetric encryption (e.g., AES-GCM, ChaCha20) uses a shared session key for fast bulk data encryption.",
                my_explanation="",
                category="Cybersecurity Fundamentals",
                difficulty="Easy",
                status="To Learn",
                is_bookmarked=True,
                tags=["cryptography", "tls"],
            )
        )

    db.add(
        DailyFocusItem(
            user_id=user_id,
            title="Update your profile details & upload your resumes",
            priority="High",
        )
    )
    db.add(
        TimelineEvent(
            user_id=user_id,
            title="Created NEXUS Personal Workspace",
            event_type="milestone",
            event_date="2026-11-28",
            description=f"Initialized private workspace for {display_name}.",
        )
    )
    db.add(
        ActivityLog(
            user_id=user_id,
            action="initialized",
            entity_type="system",
            entity_title=f"Workspace initialized for {display_name}",
        )
    )
    db.commit()

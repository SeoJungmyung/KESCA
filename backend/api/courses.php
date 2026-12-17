<?php
require_once __DIR__ . '/../auth.php';
require_once __DIR__ . '/../db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    jsonError('METHOD_NOT_ALLOWED', 'Only GET is allowed.', 405);
}

$courses = array(
    array(
        'id' => 'commercial-cooking-operations',
        'title' => 'Inspecting Ventilation Systems for Commercial Cooking Operations',
        'subtitle' => 'Supplementary Training for Inspectors (2022 Commercial Cooking Operations)',
        'level' => 'Inspectors, Contractors & Restaurant Owners',
        'owner_price_label' => 'Free',
        'employee_price_label' => 'Inquire',
        'description' => 'This Air-Medics Inc. training course on Inspecting Ventilation Control Systems for Commercial Cooking Operations is designed to provide restaurant exhaust cleaning contractors, fire, health and building inspectors with state-of-the-art research and tools to ensure the maintenance of clean and healthy kitchen exhaust systems in commercial cooking operations. This course teaches NFPA [National Fire Prevention Association] standard guidelines, as well as supplemental tasks currently not covered by the NFPA fire prevention standard of kitchen safety.',
        'parts' => array(
            array(
                'part' => 'PART ONE',
                'title' => 'Part 1: Inspection Foundations, Fire Hazards & Scheduling',
                'status' => 'available',
                'sections' => array(
                    array(
                        'code' => 'A',
                        'title' => 'PART ONE A — COURSE INTRODUCTION AND PURPOSE',
                        'subsections' => array(
                            array(
                                'heading' => 'Course Outline — General',
                                'content' => "This course is developed for building owners, restaurant owners, exhaust cleaning contractors, fire, and health and building inspectors to provide the basic information for the effective inspection of ventilation control systems associated with commercial cooking establishments.\n\nIndividuals are encouraged to take this course to learn how to inspect restaurants thoroughly and to learn of independent firm inspection options that are also available. Benefits of taking the course include refreshing inspection skills and orientation, learning additional skills and techniques required to perform thorough, efficient inspections, and ensuring that inspection techniques meet requirements from existing industry standards, governing policies and insurance industry regulations.\n\nThis course teaches NFPA [National Fire Prevention Association] standard guidelines, as well as supplemental tasks currently not covered by the NFPA fire prevention standard of kitchen safety.",
                            ),
                            array(
                                'heading' => 'Background',
                                'content' => "Experience has indicated that very few systems are clean or are cleaned to a standard that effectively reduces the risks to health and safety. There is currently no preventative maintenance code. There is no one proactively addressing designated substances and other environmental hazards such as mold. Older systems may not only pose a greater risk of fire, but also a greater risk of contamination. After new systems are installed and are operating, the contamination process will continue throughout the system's lifetime. Low efficiency air filtration, air bypass, lack of an inspection program or access, humid conditions, and many other factors can result in severely contaminated systems.\n\nAll employers must, as far as reasonably practicable, ensure the health and safety of all employees and occupants. With the growing awareness and concern of the possible health issues related to ventilation, air-conditioning, makeup air systems and exhaust systems, our recommendation is to institute a standard for a periodic inspection program.\n\nThere are no direct legal provisions on maintaining a certain standard of IAQ and duct system cleanliness. When an air system is a source from which contaminants are introduced into an occupied space, properly performed cleaning and decontaminating should take place to reduce or eliminate contaminant introduction and also reduce the risk of fire. Carpet and upholstery should be included.\n\nWe know that periodic cleaning is necessary to remove the build up of oils and grease in kitchen exhaust systems to reduce the risk of fire and ensure the safety of buildings and individuals. Contaminated systems are also a risk to health that can be managed similarly. Contaminants in systems can take many forms, including a number of common types such as dust particles, mould spores, debris, man-made vitreous fibres and other items. Biological contaminants may include bacteria, fungi (mould and mildew), viruses, animal waste, mites, insects, pollen, other pest control related issues and the by-products of these elements.\n\nIt is the intention of KESCA to develop the industry standards, in conjunction with other standards and publications in order to provide the best practice of work for the benefit of the related industry.",
                            ),
                            array(
                                'heading' => 'Objectives',
                                'content' => "The main objective is to educate affected industries and general public of the importance of preventative maintenance and indoor air quality in relation to health and safety.\nTarget audience: Business owners, trade professionals, fire, health, building, bylaw, insurance and fire suppression.",
                            ),
                            array(
                                'heading' => 'Prerequisites',
                                'content' => "Those of you already in the industry most likely have an understanding of the various codes and standards. Some of the recommended pre-course reading is contained in the following:\n- NFPA 96 Standard (National Fire Prevention Association)\n- Fire Code\n- Building Code\n- ASHRAE Manuals\n- Fire Marshals Act\n- Food Premises Regulation\n- Liquor License Act",
                            ),
                            array(
                                'heading' => 'Pre-Training Knowledge Test & Evaluation',
                                'content' => "The purpose of the Pre-Training Knowledge Test is to determine the knowledge levels of course participants in order to demonstrate course efficiency and outcome. Results will be held against the Post-Training Knowledge Test & Evaluation.",
                            ),
                        ),
                    ),
                    array(
                        'code' => 'B',
                        'title' => 'PART ONE B — UNDERSTANDING INSPECTION GOALS AND TASKS',
                        'subsections' => array(
                            array(
                                'heading' => 'Establishing Inspection Requirements and Goals',
                                'content' => "The proposed inspection will add much needed recommendations that have not been covered in the manuals reviewed.\n\nRestaurant facility professionals are charged with protecting their spaces from potential fire with the minimum fire safety requirement laid out in the NFPA 96 Standard. Many restaurant owners do not understand why they would now need to have their food service or exhaust systems inspected and cleaned regularly. Most have never been taught that it is a source of serious health risks and is required.\n\nKey Risks:\n- Risk of fire due to build-up of grease and other particulate in exhaust systems that are not being cleaned effectively or to health and safety standard.\n- Risk to health and safety of staff and patrons due to degradation and contamination of systems and equipment with lack of cleaning and preventive maintenance.\n- Out of date or improperly stored or maintained fire safety equipment such as fire extinguishers raise the safety risks for fire.\n- Improperly cleaned and maintained refrigeration equipment, such as coils, can reduce the efficiency of equipment, spoiling the food stored within.\n- Exposing customers to risks due to mold, pest control issues and other environmental risks (Legionnaires disease).\n- Improper filtering, repair or servicing of systems raises energy costs, reduces effectiveness, raises the risk of fire, reduces overall productivity of staff and can contaminate the air we breathe and food we eat.\n- Pigeon and bat waste at air intake ventilation can carry microorganisms throughout the system with serious health risks.\n- Mould is commonly present in poorly maintained ventilation and exhaust systems due to improper filters, seals and building leaks.\n- Damaged or exposed acoustical lining can spread insulation fibres through the air systems.\n\nGoals of an Inspection:\n- To reduce the risk of fire and ensure that industry standards and codes are followed.\n- To ensure a higher standard of cleanliness and reduce health and safety risks — better for business, staff, customers and the environment.\n- To promote the payback ratio and make known the benefits of preventive maintenance.\n- To assist KESCA with monitoring the industry through a licensing and certification process.",
                            ),
                            array(
                                'heading' => 'Reviewing Inspection Tasks',
                                'content' => "Core task is to ensure standards are being met — priorities, enforcement and best practices. Always inspect ceiling spaces and hidden areas, and make sure there are no obstructions for cleaning contractors. Provide a core task inspection checklist using a combination of checklists and recommendations.",
                            ),
                            array(
                                'heading' => 'NFPA Standard Inspection Tasks (NFPA 96)',
                                'content' => "- 11.4.1: Upon inspection, if found to be contaminated with deposits from grease-laden vapors, the entire exhaust system shall be cleaned by a properly trained, qualified, and certified company or person(s) acceptable to the authority having jurisdiction in accordance with Section 11.3.\n- 11.4.12: When a vent cleaning service is used, a certificate showing date of inspection or cleaning shall be maintained on the premises.\n- 11.4.14 / 11.2.8: Where required, certificates of inspection, cleaning, and maintenance shall be submitted/forwarded to the authority having jurisdiction (Insurance, Fire Marshal).\n- 4.3.1: Openings shall be provided at the sides or at the top of the duct, whichever is more accessible, and at changes of direction.\n- 11.4.9: All access panels (doors) and cover plates shall be replaced.\n- 11.4.2: Hoods, grease removal devices, fans, ducts and other appurtenances shall be cleaned to bare metal prior to surfaces becoming heavily contaminated with grease or oily sludge.\n- 7.8.3 (5): All ductwork pitched to drain the grease back into the hood(s), or with a drain provided to bring the grease back into a container within the building or into a remote grease trap.\n- 7.8.2.1: Rooftop terminations shall have a minimum of 3.05 m (10 ft) of horizontal clearance from the outlet to adjacent buildings, property lines and air intakes.\n- 8.1.1.1: Approved up-blast fans with motors surrounded by the air stream shall be hinged, supplied with flexible weatherproof electrical cable and service hold-open retainers, and listed for this use.\n- 14.8.1 & 14.8.3: Solid-fuel combustion chambers and flues/chimneys shall be scraped clean and inspected weekly.",
                            ),
                            array(
                                'heading' => 'Supplemental Inspection Tasks Not Covered by NFPA',
                                'content' => "- Fire Code — Commercial Cooking Equipment 2.6.1.12 – 2.6.1.14\n- ASHRAE Manuals (Duct design considerations, Environmental Health, Kitchen Ventilation, Building Commissioning, Make-up air, Air Filtration systems)\n- UL 300 / ULC 1254 and NFPA 17A wet chemical fire extinguishers\n- Be aware of buildings that have no apparent asbestos management plan in place\n- Include list of additional equipment needed for excluded tasks",
                            ),
                        ),
                    ),
                    array(
                        'code' => 'C',
                        'title' => 'PART ONE C — IDENTIFYING FIRE HAZARDS FOR INSPECTION',
                        'subsections' => array(
                            array(
                                'heading' => 'Fire Hazards to Inspect',
                                'content' => "When walking or driving up to the building, look on the side and top of the building for the exhaust system. In most cases you can tell if they have not been installed to standard.\n- Are the proper access doors being used?\n- Is there any leakage from the main duct?\n- Is there a build-up of grease, oil or debris behind or under equipment?\n- Do the ceiling spaces contain debris or build-up of grease or oil?\n- Is the drywall fire rated?\n- Is there a large amount of grease on the rooftop near the exhaust fan?\n- Has the fire extinguisher system been checked recently?\n- Are the fire linkages or fire suppression systems in good shape or covered in oil/grease?\n- Is there build-up of oil or grease on lighting fixtures and is wiring secure?\n- Are there any holes in floors that expose electrical cables to water?\n- Are the grease drip trays full of grease?\n- Have the filters been cleaned recently?\n- Are refrigeration coils coated with grease or dust?",
                            ),
                            array(
                                'heading' => 'Fire Extinguishing Equipment (NFPA 96 Chapter 10)',
                                'content' => "- 10.1: Fire extinguishing equipment for the protection of grease removal devices, hood exhaust plenums, and exhaust duct systems shall be provided.\n- 10.2: Equipment shall include both automatic fire-extinguishing systems (UL 300) as primary protection and portable fire extinguishers (NFPA 10, saponifying agents) as secondary backup, with a conspicuous placard.\n- 10.3: Fixed pipe extinguishing systems in a single hazard area shall be arranged for simultaneous automatic operation.\n- 10.4: Upon activation, all sources of fuel and electric power producing heat to protected equipment (and gas appliances under the same hood) shall automatically shut off and require manual reset.\n- 10.5: Manual activation must be readily accessible between 1067 mm and 1219 mm (42–48 in.) above the floor in a path of egress.\n- 10.6–10.7: System annunciation (audible/visual alarm and building fire alarm tie-in) and supervision.\n- 10.9–10.10: Review, certification by qualified installers, and portable K-class fire extinguishers.",
                            ),
                            array(
                                'heading' => 'Exhaust Duct Systems (NFPA 96 Chapter 7)',
                                'content' => "The exhaust system includes grease drip trays, collectors/pans, filters, hoods, horizontal and riser ducts, access doors, dampers, silencers and exhaust fan including drain and grease collector.\nTypes of Exhaust Systems: Light duty (up to 400°F), Medium duty (up to 400°F), Heavy duty (up to 600°F), Extra heavy duty / solid fuel (up to 700°F).\n\nKey Chapter 7 Requirements:\n- 7.1: Ducts shall not pass through fire walls, must lead directly to the exterior, must not interconnect with other ventilation systems, and must have no dips or traps. Access panels must be labeled: ACCESS PANEL — DO NOT OBSTRUCT.\n- 7.3–7.4: Openings at sides/top and at changes of direction; within 18 in. of dampers; within 3 ft on each side of inline fans. Access panels must match duct material/thickness, use 1500°F greasetight gasket/sealant, and use non-penetrating fasteners.\n- 7.5: Carbon steel (>= 1.37 mm / 16 MSG) or stainless steel (>= 1.09 mm / 18 MSG) with liquidtight continuous external welds; telescoping/bell/flanged joints (no butt welds).\n- 7.7: Fire-rated enclosures (1-hour under 4 stories; 2-hour for 4+ stories) with proper clearance and listed fire doors.\n- 7.8: Rooftop terminations (min 10 ft from adjacent buildings/property lines/air intakes, 5 ft from combustible structures, 18 in. duct-to-roof, 40 in. discharge-to-roof, hinged upblast fan, rainproof grease collector) and wall terminations.",
                            ),
                            array(
                                'heading' => 'Make Up Air Systems',
                                'content' => "The Make up air system includes the housing, acoustical lining, filters, blowers, ducts, grilles and openings. It is usually located right beside the hood to reduce conditioned air loss by supplying outside air for the hood to exhaust.\nThree methods of discharge: front face discharge, down discharge, internal discharge.\nCommon hazards: filter problems, dirty blower blades, dead birds, insects, bird waste, mice waste.",
                            ),
                            array(
                                'heading' => 'Water Disposal Systems',
                                'content' => "All food service businesses require a grease trap to collect grease from dishwashers and slop sinks.\nCommon Issues: Restaurant staff or contractors dumping grease-laden wash water in mop sinks (not recommended and disallowed by most municipalities — wastewater must be collected and disposed of at a water filtration plant).\nChecklist: Self-cleaning hood system type, grease trap maintenance records, gasket condition, capacity, access, contractor wastewater transport/disposal permits, fire hydrant water permits, and compost collection agreements.",
                            ),
                            array(
                                'heading' => 'Other Fire Risks, Safety Hazards & Standard Tools',
                                'content' => "Other Common Problems:\n- Pigeon/mouse/bat waste on rooftops, walls, ceiling plenums and under equipment\n- Old ducts that are not welded (KESCA position: grandfathering is not permitted)\n- Mould on/in refrigeration systems, ceiling tiles, or ducts\n- Duct leaks, electrical shorts from grease buildup, missing fan hinge assemblies, missing roof protection plans, holes in floors exposing basement electrical work, unbalanced fans, and slippery grease on kitchen floors.\n\nStandard Tools Required for Inspection:\n- Ladder and straps to fasten ladder to roof\n- Gloves, respirator, eye and ear protection\n- Flashlight or extension light\n- Assorted/adjustable screwdrivers, needle nose pliers, adjustable wrenches\n- Inspection mirror, cloths/rags, and measuring tape",
                            ),
                        ),
                    ),
                    array(
                        'code' => 'D',
                        'title' => 'PART ONE D — SCHEDULING INSPECTIONS',
                        'subsections' => array(
                            array(
                                'heading' => 'Timing',
                                'content' => "Avoid inspections during peak restaurant hours. The best times to schedule inspections are between 9:30–11:15 am or 2:00–4:15 pm.",
                            ),
                            array(
                                'heading' => 'Inspection Frequency Requirements (NFPA 96 Chapter 11, Section 11.3)',
                                'content' => "The entire exhaust system shall be inspected by a properly trained, qualified, and certified company or person(s) acceptable to the authority having jurisdiction in accordance with Table 11.3:\n\n- Solid Fuel Cooking Operations (Monthly): Systems serving solid fuel cooking operations (wood, charcoal, etc.). Follow NFPA 14.8.1–14.8.5.\n- High Volume Cooking Operations (Quarterly): 24-hour cooking, charbroiling, wok cooking, high-volume chain locations.\n- Moderate Volume Cooking Operations (Semiannually): French fry stands, breakfast locations, donut shops (cleaning plus inspection every six months).\n- Low Volume Cooking Operations (Annually): Delis, cafeterias, churches, social clubs, seasonal businesses (minimum one inspection per year).",
                            ),
                        ),
                    ),
                ),
            ),
            array(
                'part' => 'PART TWO',
                'title' => 'Part 2: System-Specific Inspections',
                'status' => 'coming_soon',
                'note' => 'Coming Soon — Course content for Part 2 is currently in preparation.',
                'sections' => array(
                    array('code' => 'A', 'title' => 'PART TWO A — Inspecting Kitchen Exhaust Systems', 'status' => 'coming_soon'),
                    array('code' => 'B', 'title' => 'PART TWO B — Inspecting Make Up Air Systems', 'status' => 'coming_soon'),
                    array('code' => 'C', 'title' => 'PART TWO C — Inspecting Refrigeration Units', 'status' => 'coming_soon'),
                    array('code' => 'D', 'title' => 'PART TWO D — Inspecting Air Conditioning Systems', 'status' => 'coming_soon'),
                    array('code' => 'E', 'title' => 'PART TWO E — Inspecting Water Disposal Systems', 'status' => 'coming_soon'),
                ),
            ),
            array(
                'part' => 'PART THREE',
                'title' => 'Part 3: Enforcement, Review & Evaluation',
                'status' => 'coming_soon',
                'note' => 'Coming Soon — Course content for Part 3 is currently in preparation.',
                'sections' => array(
                    array('code' => 'A', 'title' => 'PART THREE A — Working with Grandfather Clauses', 'status' => 'coming_soon'),
                    array('code' => 'B', 'title' => 'PART THREE B — Consequences of Incomplete Inspections', 'status' => 'coming_soon'),
                    array('code' => 'C', 'title' => 'PART THREE C — Review', 'status' => 'coming_soon'),
                    array('code' => 'D', 'title' => 'PART THREE D — Post-Training Knowledge Test and Evaluation', 'status' => 'coming_soon'),
                    array('code' => 'E', 'title' => 'PART THREE E — Course Conclusion', 'status' => 'coming_soon'),
                ),
            ),
        ),
    ),
    array(
        'id' => 'duct-cleaning',
        'title' => 'Duct Cleaning',
        'subtitle' => 'Commercial Kitchen Exhaust, HVAC, Coils & Access Door Installation',
        'level' => 'Technicians & Crew Supervisors',
        'owner_price_label' => 'Free',
        'employee_price_label' => 'Inquire',
        'description' => 'Practical field training manual covering duct cleaning procedures, high-pressure and manual kitchen exhaust cleaning, access door installation, coils and grilles, toilet exhaust ducts, vacuum setup, walk-in refrigeration systems, and fan coil units.',
        'parts' => array(
            array(
                'part' => 'MODULES',
                'title' => 'Duct Cleaning Field Procedures',
                'status' => 'available',
                'sections' => array(
                    array(
                        'code' => '1',
                        'title' => 'General Duct & Return Air Cleaning',
                        'subsections' => array(
                            array(
                                'heading' => 'Tools & Preparation',
                                'content' => "Tools needed: ladder, drill, plugs, magic marker, hammer, chisel or screwdriver, exacto knife, tin foil duct tape, vise grips, duct brushes, rubber gloves.\n\nDisconnect fire sensors before working and reconnect after completion. Turn system off, cover computers, personal items and desks with plastic, install access doors, connect vacuum, brush from top to bottom toward the vacuum, blow with air compressor whipping attachment, seal holes with plugs, and verify balancing dampers are open 100%.",
                            ),
                        ),
                    ),
                    array(
                        'code' => '2',
                        'title' => 'Access Door Installation & Vacuum Setup',
                        'subsections' => array(
                            array(
                                'heading' => 'Access Doors (Latch, Sandwich & Standard Sheet Metal)',
                                'content' => "Trace template, cut opening, cover exposed insulation with tin foil duct tape, and install Latch Type, Sandwich Type, or Standard Sheet Metal access doors per specification. Ensure vacuum blowers, HEPA filters, and bag filters are properly connected and grounded.",
                            ),
                        ),
                    ),
                    array(
                        'code' => '3',
                        'title' => 'Kitchen Exhaust Pressure Washing & Manual Scraping',
                        'subsections' => array(
                            array(
                                'heading' => 'Two-Operator Kitchen Cleaning Protocol',
                                'content' => "Protect cooking equipment with plywood, moving blankets, tarps and plastic. Remove filters and grease collector. Scrape heavy buildup into buckets, apply heavy-duty degreaser, and wash from the rooftop exhaust fan and hinge assembly down through the riser and horizontal ducts into containment. Never damage fire suppression fusible links. Account for all tools and leave the kitchen clean.",
                            ),
                        ),
                    ),
                    array(
                        'code' => '4',
                        'title' => 'Walk-In Refrigeration & Fan Coil Units',
                        'subsections' => array(
                            array(
                                'heading' => 'Coils, Motors & Drain Pans',
                                'content' => "Remove food before cleaning coils, cover electric fan motors with plastic, apply food-safe coil cleaner, spray straight into fins to avoid bending, clean drain pans, sanitize interior, dry completely, and restore.",
                            ),
                        ),
                    ),
                ),
            ),
        ),
    ),
);

if (isset($_GET['id']) && $_GET['id'] !== '') {
    $id = trim($_GET['id']);
    foreach ($courses as $course) {
        if ($course['id'] === $id) {
            $user = getCurrentUser();
            if ($user === null) {
                jsonError('UNAUTHORIZED', 'Please sign in to view this course.', 401);
            }
            if ($user['role'] !== 'admin') {
                $pdo = getDb();
                $stmt = $pdo->prepare(
                    'SELECT status FROM enrollments WHERE user_id = :user_id AND course_id = :course_id ORDER BY created_at DESC LIMIT 1'
                );
                $stmt->execute(array(
                    ':user_id' => $user['id'],
                    ':course_id' => $id,
                ));
                $enrollment = $stmt->fetch();

                if ($enrollment && $enrollment['status'] === 'pending') {
                    jsonError('ENROLLMENT_PENDING', 'Your enrollment is pending admin approval.', 403);
                }

                $allowedRoles = array('educator', 'business', 'inspector');
                if (!in_array($user['role'], $allowedRoles, true) || !$enrollment || $enrollment['status'] !== 'enrolled') {
                    jsonError('FORBIDDEN', 'Approved enrollment is required to view this course.', 403);
                }
            }
            jsonResponse($course);
        }
    }
    jsonError('NOT_FOUND', 'Course not found.', 404);
}

$summary = array();
foreach ($courses as $course) {
    $parts = array();
    foreach ($course['parts'] as $part) {
        $sections = array();
        foreach ($part['sections'] as $sec) {
            $sections[] = array(
                'code' => $sec['code'],
                'title' => $sec['title'],
            );
        }
        $parts[] = array(
            'part' => $part['part'],
            'title' => $part['title'],
            'status' => $part['status'],
            'note' => isset($part['note']) ? $part['note'] : null,
            'sections' => $sections,
        );
    }
    $summary[] = array(
        'id' => $course['id'],
        'title' => $course['title'],
        'subtitle' => $course['subtitle'],
        'level' => $course['level'],
        'owner_price_label' => $course['owner_price_label'],
        'employee_price_label' => $course['employee_price_label'],
        'description' => $course['description'],
        'parts' => $parts,
    );
}
jsonResponse($summary);


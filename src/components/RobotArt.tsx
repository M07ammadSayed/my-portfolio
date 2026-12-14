"use client";

/**
 * The robot, drawn as vector.
 *
 * The same art the hero uses, lifted out so a stage can hold it at full size.
 * Every part is a group: the head, the visor, the eyes, the voice bars, the
 * scan line. The eyes sit inside robot-eye-track, which is the group the
 * stage moves toward the pointer; the blink stays on the eyes themselves so
 * the two transforms never fight.
 */
export default function RobotArt({ className = "" }: { className?: string }) {
	return (
		<svg
								className="ms-figure"
								viewBox="0 56 320 420"
								preserveAspectRatio="xMidYMax meet"
								role="presentation"
								aria-hidden="true"
							>
								<defs>
									<linearGradient id="mhf-head-fill" x1="0.15" y1="0" x2="0.7" y2="1">
										<stop offset="0" stopColor="#1b2027" />
										<stop offset="0.55" stopColor="#111419" />
										<stop offset="1" stopColor="#0a0c0f" />
									</linearGradient>
									<linearGradient id="mhf-rim" x1="0" y1="0.2" x2="1" y2="0.9">
										<stop offset="0.42" stopColor="#e8a33d" stopOpacity="0" />
										<stop offset="0.82" stopColor="#e8a33d" stopOpacity="0.3" />
										<stop offset="1" stopColor="#e8a33d" stopOpacity="0.7" />
									</linearGradient>
									<linearGradient id="mhf-rim-cool" x1="1" y1="0.3" x2="0" y2="1">
										<stop offset="0.5" stopColor="#8fa6c4" stopOpacity="0" />
										<stop offset="1" stopColor="#8fa6c4" stopOpacity="0.32" />
									</linearGradient>
									<radialGradient id="mhf-plinth" cx="0.5" cy="0" r="0.9">
										<stop offset="0" stopColor="#e8a33d" stopOpacity="0.12" />
										<stop offset="1" stopColor="#e8a33d" stopOpacity="0" />
									</radialGradient>
									<linearGradient id="mhf-reflect-fade" x1="0" y1="398" x2="0" y2="474" gradientUnits="userSpaceOnUse">
										<stop offset="0" stopColor="#fff" stopOpacity="0.55" />
										<stop offset="0.55" stopColor="#fff" stopOpacity="0.12" />
										<stop offset="1" stopColor="#fff" stopOpacity="0" />
									</linearGradient>
									<mask id="mhf-reflect-mask">
										<rect x="0" y="396" width="320" height="80" fill="url(#mhf-reflect-fade)" />
									</mask>
									<clipPath id="mhf-head-clip">
										<path d="M160 76 C207 76 233 111 233 161 C233 208 209 245 181 259 L160 268 L139 259 C111 245 87 208 87 161 C87 111 113 76 160 76 Z" />
									</clipPath>
								</defs>
		
								{/* the ground the figure stands on, and the figure's own
								    reflection in it */}
								<ellipse cx="160" cy="352" rx="150" ry="34" fill="url(#mhf-plinth)" />
		
								<g className="ms-halo" fill="none" stroke="#242a31">
									<circle cx="160" cy="166" r="134" strokeDasharray="2 11" />
									<circle cx="160" cy="166" r="107" strokeDasharray="1 7" opacity="0.75" />
									<path d="M160 22 v14 M160 296 v14 M16 166 h14 M290 166 h14" />
								</g>
		
								<g className="ms-mirror" transform="translate(0, 480) scale(1, -0.2)" mask="url(#mhf-reflect-mask)">
									<use href="#mhf-art" />
								</g>
		
								<g id="mhf-art">
									{/* shoulders, then neck, then the head on top of both */}
									<path
										d="M26 400 C33 336 82 300 120 289 L200 289 C238 300 287 336 294 400 Z"
										fill="#11151b"
										stroke="#272d35"
									/>
									<path d="M120 289 L200 289 L196 306 L124 306 Z" fill="#0b0d10" />
									<path d="M139 248 h42 l3 44 h-48 Z" fill="#0c0e12" stroke="#20252c" />
									<path d="M104 318 C124 310 196 310 216 318" fill="none" stroke="#1d2229" />
									<path d="M92 340 h136" stroke="#1a1e24" />
		
									<g className="ms-head">
										<path
											d="M160 76 C207 76 233 111 233 161 C233 208 209 245 181 259 L160 268 L139 259 C111 245 87 208 87 161 C87 111 113 76 160 76 Z"
											fill="url(#mhf-head-fill)"
											stroke="#262c34"
										/>
										<path
											d="M160 76 C207 76 233 111 233 161 C233 208 209 245 181 259 L160 268 L139 259 C111 245 87 208 87 161 C87 111 113 76 160 76 Z"
											fill="none"
											stroke="url(#mhf-rim)"
											strokeWidth="1.8"
										/>
										<path
											d="M160 76 C113 76 87 111 87 161 C87 208 111 245 139 259"
											fill="none"
											stroke="url(#mhf-rim-cool)"
											strokeWidth="1.2"
										/>
										<path
											d="M186 84 C214 100 226 128 224 160"
											fill="none"
											stroke="#e8a33d"
											strokeOpacity="0.24"
										/>
		
										<g className="ms-visor">
											<rect
												x="106"
												y="145"
												width="108"
												height="35"
												rx="17"
												fill="#050608"
												stroke="#2b3138"
											/>
											<g className="robot-eye-track">
										<g className="ms-eyes" fill="#e8a33d">
												<rect x="123" y="158" width="27" height="7" rx="3.5" />
												<rect x="170" y="158" width="27" height="7" rx="3.5" />
											</g>
										</g>
										</g>
		
										<path d="M126 200 C142 213 178 213 194 200" fill="none" stroke="#20252c" />
										<path d="M112 120 C122 106 138 98 152 96" fill="none" stroke="#20252c" />
		
										<g className="ms-voice" fill="#e8a33d">
											<rect x="149" y="228" width="4" height="8" rx="2" />
											<rect x="157" y="225" width="4" height="13" rx="2" />
											<rect x="165" y="228" width="4" height="8" rx="2" />
										</g>
		
										<g clipPath="url(#mhf-head-clip)">
											<rect
												className="ms-scan"
												x="86"
												y="78"
												width="148"
												height="2"
												fill="#e8a33d"
												opacity="0.16"
											/>
										</g>
									</g>
								</g>
							</svg>
	);
}

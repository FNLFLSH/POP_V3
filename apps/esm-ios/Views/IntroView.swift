//
//  IntroView.swift
//  POP.ESM
//
//  POP logo intro animation
//

import SwiftUI

struct IntroView: View {
    @EnvironmentObject var appState: AppState
    @State private var logoOpacity: Double = 0
    @State private var logoScale: CGFloat = 0.5
    @State private var buttonOpacity: Double = 0
    @State private var isAnimating = false
    
    var body: some View {
        ZStack {
            Color.black
                .ignoresSafeArea()
            
            VStack(spacing: 40) {
                // POP Logo
                Text("POP")
                    .font(.system(size: 72, weight: .bold, design: .rounded))
                    .foregroundColor(.white)
                    .opacity(logoOpacity)
                    .scaleEffect(logoScale)
                    .shadow(color: .blue.opacity(0.8), radius: 20, x: 0, y: 0)
                    .onAppear {
                        withAnimation(.easeOut(duration: 1.0)) {
                            logoOpacity = 1.0
                            logoScale = 1.0
                        }
                        
                        DispatchQueue.main.asyncAfter(deadline: .now() + 1.0) {
                            withAnimation(.easeIn(duration: 0.5)) {
                                buttonOpacity = 1.0
                            }
                        }
                    }
                
                // Plus Button
                Button(action: {
                    handlePlusButtonTap()
                }) {
                    Image(systemName: "plus.circle.fill")
                        .font(.system(size: 44))
                        .foregroundColor(.white)
                        .opacity(buttonOpacity)
                }
                .disabled(buttonOpacity < 1.0)
            }
        }
    }
    
    private func handlePlusButtonTap() {
        guard !isAnimating else { return }
        isAnimating = true
        
        // Dissolve animation
        withAnimation(.easeIn(duration: 0.8)) {
            logoOpacity = 0
            buttonOpacity = 0
        }
        
        // Transition to grid world
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.8) {
            appState.currentPhase = .dataIngestion
        }
    }
}


//
//  RootView.swift
//  POP.ESM
//
//  Root view that handles phase transitions
//

import SwiftUI

struct RootView: View {
    @EnvironmentObject var appState: AppState
    
    var body: some View {
        ZStack {
            Color.black
                .ignoresSafeArea()
            
            switch appState.currentPhase {
            case .intro:
                IntroView()
            case .dataIngestion:
                DataIngestionView()
            case .build:
                BuildView()
            case .execution:
                ExecutionView()
            }
        }
    }
}

